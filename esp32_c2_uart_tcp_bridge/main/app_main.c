#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <sys/param.h>
#include <sys/socket.h>
#include <netinet/tcp.h>

#include "freertos/FreeRTOS.h"
#include "freertos/event_groups.h"
#include "freertos/ringbuf.h"
#include "freertos/task.h"

#include "driver/uart.h"

#include "esp_event.h"
#include "esp_http_server.h"
#include "esp_log.h"
#include "esp_mac.h"
#include "esp_netif.h"
#include "esp_system.h"
#include "esp_wifi.h"
#include "nvs.h"
#include "nvs_flash.h"

#define AP_CHANNEL 6
#define AP_MAX_CONN 4
#define AP_PASSWORD "carhome123"
#define ADMIN_DEFAULT_PASSWORD "admin1234"
#define DEFAULT_TCP_PORT 5000

#define UART_PORT UART_NUM_0
#define UART_TX_PIN 20
#define UART_RX_PIN 19
#define UART_RTS_PIN 18
#define UART_CTS_PIN 17

#define UART_RX_TASK_STACK 4096
#define UART_TX_TASK_STACK 4096
#define TCP_RX_TASK_STACK 4096
#define TCP_TX_TASK_STACK 4096

#define UART_RINGBUF_SIZE (32 * 1024)
#define TCP_RINGBUF_SIZE (32 * 1024)
#define TCP_SEND_CHUNK 1460

#define WIFI_CONNECTED_BIT BIT0
#define WIFI_FAIL_BIT BIT1

typedef enum {
    MODE_AP_CONFIG = 0,
    MODE_STA_CONNECTING,
    MODE_BUSINESS,
} device_mode_t;

typedef struct {
    char wifi_ssid[32];
    char wifi_pass[64];
    uint16_t tcp_port;
    int uart_baud;
    uint8_t uart_data_bits;
    uint8_t uart_stop_bits;
    uint8_t uart_parity;
    bool uart_flow_ctrl;
    char admin_password[32];
} device_config_t;

static const char *TAG = "c2_bridge";
static EventGroupHandle_t wifi_event_group;
static device_config_t device_config;
static httpd_handle_t web_server;
static RingbufHandle_t uart_to_tcp_rb;
static RingbufHandle_t tcp_to_uart_rb;
static int client_socket = -1;
static device_mode_t device_mode = MODE_AP_CONFIG;

static esp_err_t nvs_load_config(device_config_t *config) {
    nvs_handle_t nvs;
    esp_err_t err = nvs_open("bridge", NVS_READONLY, &nvs);
    if (err != ESP_OK) {
        return err;
    }

    size_t size = sizeof(device_config_t);
    err = nvs_get_blob(nvs, "config", config, &size);
    nvs_close(nvs);
    return err;
}

static esp_err_t nvs_save_config(const device_config_t *config) {
    nvs_handle_t nvs;
    esp_err_t err = nvs_open("bridge", NVS_READWRITE, &nvs);
    if (err != ESP_OK) {
        return err;
    }

    err = nvs_set_blob(nvs, "config", config, sizeof(device_config_t));
    if (err == ESP_OK) {
        err = nvs_commit(nvs);
    }
    nvs_close(nvs);
    return err;
}

static void config_set_defaults(device_config_t *config) {
    memset(config, 0, sizeof(*config));
    config->tcp_port = DEFAULT_TCP_PORT;
    config->uart_baud = 115200;
    config->uart_data_bits = UART_DATA_8_BITS;
    config->uart_stop_bits = UART_STOP_BITS_1;
    config->uart_parity = UART_PARITY_DISABLE;
    config->uart_flow_ctrl = false;
    strncpy(config->admin_password, ADMIN_DEFAULT_PASSWORD, sizeof(config->admin_password) - 1);
}

static void wifi_event_handler(void *arg, esp_event_base_t event_base, int32_t event_id, void *event_data) {
    if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_START) {
        esp_wifi_connect();
    } else if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_DISCONNECTED) {
        xEventGroupClearBits(wifi_event_group, WIFI_CONNECTED_BIT);
        xEventGroupSetBits(wifi_event_group, WIFI_FAIL_BIT);
        esp_wifi_connect();
    } else if (event_base == IP_EVENT && event_id == IP_EVENT_STA_GOT_IP) {
        xEventGroupSetBits(wifi_event_group, WIFI_CONNECTED_BIT);
        xEventGroupClearBits(wifi_event_group, WIFI_FAIL_BIT);
    }
}

static void wifi_init(void) {
    wifi_event_group = xEventGroupCreate();
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_ap();
    esp_netif_create_default_wifi_sta();

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(IP_EVENT, IP_EVENT_STA_GOT_IP, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_wifi_set_storage(WIFI_STORAGE_RAM));
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_APSTA));
    ESP_ERROR_CHECK(esp_wifi_start());
}

static void start_ap_config_mode(void) {
    uint8_t mac[6];
    ESP_ERROR_CHECK(esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP));
    char ssid[32];
    snprintf(ssid, sizeof(ssid), "C2_BRIDGE_%02X%02X", mac[4], mac[5]);

    wifi_config_t ap_cfg = {
        .ap = {
            .ssid_len = 0,
            .channel = AP_CHANNEL,
            .max_connection = AP_MAX_CONN,
            .authmode = WIFI_AUTH_WPA2_PSK,
        },
    };
    strncpy((char *)ap_cfg.ap.ssid, ssid, sizeof(ap_cfg.ap.ssid));
    strncpy((char *)ap_cfg.ap.password, AP_PASSWORD, sizeof(ap_cfg.ap.password));

    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &ap_cfg));
    ESP_LOGI(TAG, "AP Config SSID:%s Password:%s", ssid, AP_PASSWORD);
    device_mode = MODE_AP_CONFIG;
}

static void start_sta_connect(void) {
    wifi_config_t sta_cfg = {0};
    strncpy((char *)sta_cfg.sta.ssid, device_config.wifi_ssid, sizeof(sta_cfg.sta.ssid));
    strncpy((char *)sta_cfg.sta.password, device_config.wifi_pass, sizeof(sta_cfg.sta.password));
    sta_cfg.sta.threshold.authmode = WIFI_AUTH_WPA2_PSK;

    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &sta_cfg));
    ESP_ERROR_CHECK(esp_wifi_connect());
    device_mode = MODE_STA_CONNECTING;
}

static void switch_to_sta_only(void) {
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
}

static void switch_to_ap_sta(void) {
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_APSTA));
    start_ap_config_mode();
}

static const char *status_page_template =
    "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>C2 Bridge</title></head>"
    "<body><h2>ESP32-C2 Bridge Status</h2>"
    "<p>Mode: %s</p>"
    "<p>STA IP: %s</p>"
    "<p>TCP Port: %u</p>"
    "<p>UART: %d baud</p>"
    "<p>Client: %s</p>"
    "<a href=\"/\">Configure</a>"
    "</body></html>";

static esp_err_t handle_status(httpd_req_t *req) {
    char ip_str[32] = "-";
    esp_netif_ip_info_t ip_info;
    esp_netif_t *netif = esp_netif_get_handle_from_ifkey("WIFI_STA_DEF");
    if (netif && esp_netif_get_ip_info(netif, &ip_info) == ESP_OK) {
        snprintf(ip_str, sizeof(ip_str), IPSTR, IP2STR(&ip_info.ip));
    }

    const char *mode_str = (device_mode == MODE_AP_CONFIG) ? "AP_CONFIG" :
        (device_mode == MODE_STA_CONNECTING) ? "STA_CONNECTING" : "BUSINESS";

    const char *client_state = (client_socket >= 0) ? "connected" : "disconnected";

    char response[512];
    snprintf(response, sizeof(response), status_page_template, mode_str, ip_str, device_config.tcp_port,
             device_config.uart_baud, client_state);

    httpd_resp_send(req, response, HTTPD_RESP_USE_STRLEN);
    return ESP_OK;
}

static const char *config_page =
    "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>C2 Bridge Config</title></head><body>"
    "<h2>Wi-Fi + UART + TCP Config</h2>"
    "<form method=\"post\" action=\"/save\">"
    "<label>Admin Password:</label><input name=\"admin\" type=\"password\" required><br>"
    "<label>Wi-Fi SSID:</label><input name=\"ssid\" required><br>"
    "<label>Wi-Fi Password:</label><input name=\"pass\" type=\"password\" required><br>"
    "<label>TCP Port:</label><input name=\"port\" value=\"5000\"><br>"
    "<label>UART Baud:</label><input name=\"baud\" value=\"115200\"><br>"
    "<label>UART Flow Control (RTS/CTS 1/0):</label><input name=\"flow\" value=\"0\"><br>"
    "<button type=\"submit\">Save</button>"
    "</form>"
    "<p><a href=\"/status\">Status</a></p>"
    "</body></html>";

static esp_err_t handle_root(httpd_req_t *req) {
    httpd_resp_send(req, config_page, HTTPD_RESP_USE_STRLEN);
    return ESP_OK;
}

static void parse_kv(char *buf, const char *key, char *out, size_t out_len) {
    char *pos = strstr(buf, key);
    if (!pos) {
        return;
    }
    pos += strlen(key);
    if (*pos != '=') {
        return;
    }
    pos++;
    char *end = strchr(pos, '&');
    size_t len = end ? (size_t)(end - pos) : strlen(pos);
    if (len >= out_len) {
        len = out_len - 1;
    }
    memcpy(out, pos, len);
    out[len] = '\0';
}

static esp_err_t handle_save(httpd_req_t *req) {
    char buf[512];
    int received = httpd_req_recv(req, buf, sizeof(buf) - 1);
    if (received <= 0) {
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "No data");
        return ESP_FAIL;
    }
    buf[received] = '\0';

    char admin[32] = {0};
    parse_kv(buf, "admin", admin, sizeof(admin));
    if (strcmp(admin, device_config.admin_password) != 0) {
        httpd_resp_send_err(req, HTTPD_401_UNAUTHORIZED, "Invalid admin password");
        return ESP_FAIL;
    }

    parse_kv(buf, "ssid", device_config.wifi_ssid, sizeof(device_config.wifi_ssid));
    parse_kv(buf, "pass", device_config.wifi_pass, sizeof(device_config.wifi_pass));

    char port_str[8] = {0};
    parse_kv(buf, "port", port_str, sizeof(port_str));
    int port = atoi(port_str);
    if (port > 0 && port < 65535) {
        device_config.tcp_port = (uint16_t)port;
    }

    char baud_str[12] = {0};
    parse_kv(buf, "baud", baud_str, sizeof(baud_str));
    int baud = atoi(baud_str);
    if (baud > 0) {
        device_config.uart_baud = baud;
    }

    char flow_str[4] = {0};
    parse_kv(buf, "flow", flow_str, sizeof(flow_str));
    device_config.uart_flow_ctrl = (atoi(flow_str) != 0);

    nvs_save_config(&device_config);

    httpd_resp_sendstr(req, "Saved. Device will connect to STA.");
    start_sta_connect();
    return ESP_OK;
}

static httpd_handle_t start_web_server(void) {
    httpd_config_t config = HTTPD_DEFAULT_CONFIG();
    httpd_handle_t server = NULL;
    if (httpd_start(&server, &config) == ESP_OK) {
        httpd_uri_t root = {
            .uri = "/",
            .method = HTTP_GET,
            .handler = handle_root,
            .user_ctx = NULL,
        };
        httpd_register_uri_handler(server, &root);

        httpd_uri_t status = {
            .uri = "/status",
            .method = HTTP_GET,
            .handler = handle_status,
            .user_ctx = NULL,
        };
        httpd_register_uri_handler(server, &status);

        httpd_uri_t save = {
            .uri = "/save",
            .method = HTTP_POST,
            .handler = handle_save,
            .user_ctx = NULL,
        };
        httpd_register_uri_handler(server, &save);
    }
    return server;
}

static void stop_web_server(void) {
    if (web_server) {
        httpd_stop(web_server);
        web_server = NULL;
    }
}

static void uart_init(void) {
    uart_config_t uart_cfg = {
        .baud_rate = device_config.uart_baud,
        .data_bits = device_config.uart_data_bits,
        .parity = device_config.uart_parity,
        .stop_bits = device_config.uart_stop_bits,
        .flow_ctrl = device_config.uart_flow_ctrl ? UART_HW_FLOWCTRL_CTS_RTS : UART_HW_FLOWCTRL_DISABLE,
        .rx_flow_ctrl_thresh = 122,
        .source_clk = UART_SCLK_DEFAULT,
    };
    ESP_ERROR_CHECK(uart_driver_install(UART_PORT, 4096, 4096, 0, NULL, 0));
    ESP_ERROR_CHECK(uart_param_config(UART_PORT, &uart_cfg));
    ESP_ERROR_CHECK(uart_set_pin(UART_PORT, UART_TX_PIN, UART_RX_PIN,
                                 device_config.uart_flow_ctrl ? UART_RTS_PIN : UART_PIN_NO_CHANGE,
                                 device_config.uart_flow_ctrl ? UART_CTS_PIN : UART_PIN_NO_CHANGE));
}

static void uart_rx_task(void *arg) {
    uint8_t *buf = malloc(TCP_SEND_CHUNK);
    while (1) {
        int len = uart_read_bytes(UART_PORT, buf, TCP_SEND_CHUNK, pdMS_TO_TICKS(20));
        if (len > 0) {
            if (xRingbufferSend(uart_to_tcp_rb, buf, len, pdMS_TO_TICKS(10)) != pdTRUE) {
                ESP_LOGW(TAG, "UART->TCP ringbuffer full, dropping %d bytes", len);
            }
        }
    }
}

static void uart_tx_task(void *arg) {
    size_t item_size = 0;
    while (1) {
        uint8_t *data = (uint8_t *)xRingbufferReceive(tcp_to_uart_rb, &item_size, pdMS_TO_TICKS(100));
        if (data && item_size > 0) {
            uart_write_bytes(UART_PORT, data, item_size);
            vRingbufferReturnItem(tcp_to_uart_rb, data);
        }
    }
}

static void tcp_tx_task(void *arg) {
    size_t item_size = 0;
    while (1) {
        if (client_socket < 0) {
            vTaskDelay(pdMS_TO_TICKS(50));
            continue;
        }
        uint8_t *data = (uint8_t *)xRingbufferReceive(uart_to_tcp_rb, &item_size, pdMS_TO_TICKS(100));
        if (data && item_size > 0) {
            size_t total_sent = 0;
            while (total_sent < item_size && client_socket >= 0) {
                int sent = send(client_socket, data + total_sent, item_size - total_sent, 0);
                if (sent > 0) {
                    total_sent += sent;
                    continue;
                }

                if (sent < 0 && (errno == EINTR || errno == EAGAIN || errno == EWOULDBLOCK)) {
                    continue;
                }

                ESP_LOGW(TAG, "TCP send failed: errno=%d", errno);
                close(client_socket);
                client_socket = -1;
                break;
            }
            vRingbufferReturnItem(uart_to_tcp_rb, data);
        }
    }
}

static void tcp_rx_task(void *arg) {
    uint8_t *buf = malloc(TCP_SEND_CHUNK);
    while (1) {
        if (client_socket < 0) {
            vTaskDelay(pdMS_TO_TICKS(50));
            continue;
        }
        int len = recv(client_socket, buf, TCP_SEND_CHUNK, 0);
        if (len > 0) {
            if (xRingbufferSend(tcp_to_uart_rb, buf, len, pdMS_TO_TICKS(10)) != pdTRUE) {
                ESP_LOGW(TAG, "TCP->UART ringbuffer full, dropping %d bytes", len);
            }
        } else if (len == 0) {
            ESP_LOGI(TAG, "TCP client disconnected");
            close(client_socket);
            client_socket = -1;
        } else {
            ESP_LOGW(TAG, "TCP recv error");
            close(client_socket);
            client_socket = -1;
        }
    }
}

static void tcp_server_task(void *arg) {
    struct sockaddr_in addr;
    addr.sin_family = AF_INET;
    addr.sin_port = htons(device_config.tcp_port);
    addr.sin_addr.s_addr = htonl(INADDR_ANY);

    int listen_sock = socket(AF_INET, SOCK_STREAM, IPPROTO_IP);
    if (listen_sock < 0) {
        ESP_LOGE(TAG, "Unable to create socket");
        vTaskDelete(NULL);
    }

    int opt = 1;
    setsockopt(listen_sock, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
    bind(listen_sock, (struct sockaddr *)&addr, sizeof(addr));
    listen(listen_sock, 1);
    ESP_LOGI(TAG, "TCP server listening on %u", device_config.tcp_port);

    while (1) {
        struct sockaddr_in source_addr;
        socklen_t addr_len = sizeof(source_addr);
        int sock = accept(listen_sock, (struct sockaddr *)&source_addr, &addr_len);
        if (sock < 0) {
            ESP_LOGW(TAG, "Accept failed");
            continue;
        }
        if (client_socket >= 0) {
            ESP_LOGW(TAG, "Client already connected, rejecting new connection");
            close(sock);
            continue;
        }

        int flag = 1;
        setsockopt(sock, IPPROTO_TCP, TCP_NODELAY, &flag, sizeof(flag));
        client_socket = sock;
        ESP_LOGI(TAG, "Client connected");
    }
}

void app_main(void) {
    ESP_ERROR_CHECK(nvs_flash_init());
    config_set_defaults(&device_config);
    if (nvs_load_config(&device_config) != ESP_OK) {
        nvs_save_config(&device_config);
    }

    wifi_init();
    start_ap_config_mode();
    web_server = start_web_server();

    if (strlen(device_config.wifi_ssid) > 0) {
        start_sta_connect();
    }

    EventBits_t bits = xEventGroupWaitBits(wifi_event_group, WIFI_CONNECTED_BIT, pdFALSE, pdTRUE,
                                          pdMS_TO_TICKS(10000));
    if (bits & WIFI_CONNECTED_BIT) {
        device_mode = MODE_BUSINESS;
    }

    uart_to_tcp_rb = xRingbufferCreate(UART_RINGBUF_SIZE, RINGBUF_TYPE_BYTEBUF);
    tcp_to_uart_rb = xRingbufferCreate(TCP_RINGBUF_SIZE, RINGBUF_TYPE_BYTEBUF);
    uart_init();

    xTaskCreate(uart_rx_task, "uart_rx", UART_RX_TASK_STACK, NULL, 10, NULL);
    xTaskCreate(uart_tx_task, "uart_tx", UART_TX_TASK_STACK, NULL, 10, NULL);
    xTaskCreate(tcp_rx_task, "tcp_rx", TCP_RX_TASK_STACK, NULL, 9, NULL);
    xTaskCreate(tcp_tx_task, "tcp_tx", TCP_TX_TASK_STACK, NULL, 9, NULL);
    xTaskCreate(tcp_server_task, "tcp_server", 4096, NULL, 8, NULL);

    while (1) {
        EventBits_t state = xEventGroupWaitBits(wifi_event_group, WIFI_CONNECTED_BIT | WIFI_FAIL_BIT,
                                               pdFALSE, pdFALSE, pdMS_TO_TICKS(5000));
        if (state & WIFI_CONNECTED_BIT) {
            device_mode = MODE_BUSINESS;
            switch_to_sta_only();
        } else if (state & WIFI_FAIL_BIT) {
            device_mode = MODE_AP_CONFIG;
            switch_to_ap_sta();
        }
    }
}
