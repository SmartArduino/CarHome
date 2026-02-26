# ESP32-C2 UART ⇄ TCP Transparent Bridge

This folder contains an ESP-IDF project implementing a basic **UART ⇄ TCP** transparent bridge for ESP32‑C2, including AP-based web provisioning, STA reconnect, and a single-client TCP server.

## Features

- **AP provisioning portal** (default): connect to `C2_BRIDGE_XXXX` (password: `carhome123`) and open `http://192.168.4.1`.
- **Admin password** required to save settings (default: `admin1234`).
- STA connects to configured router and starts TCP server (default port `5000`).
- UART ⇄ TCP bidirectional bridging via ring buffers.
- Optional RTS/CTS flow control.

## Build

```bash
idf.py set-target esp32c2
idf.py menuconfig
idf.py build
idf.py flash monitor
```

## Notes

- UART pins default to TX=GPIO20, RX=GPIO19, RTS=GPIO18, CTS=GPIO17. Adjust for your board.
- For 1M/2M baud stability, consider increasing ring buffer sizes, enabling flow control, and tuning socket buffers.
