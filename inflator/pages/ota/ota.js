var o = require("../../lib/JLOta_1.0.1.js")
var t = (getApp(), 0);

Page({
    data: {
        devices: [],
        file: null,
        otaMsg: "",
        showOta: !1,
        otaProgress: !1,
        fileSize: 0,
        fileCrc: 0
    },
    deviceClick: function(t) {
        var e = t.currentTarget.dataset.item;
        if (1 != e.status) {
            if (o.getConnectedDevice()) return void wx.showToast({
                title: "请先断开已连接的设备",
                icon: "none"
            });
            o.connect(e), wx.showLoading({
                title: "连接中"
            });
        } else 1 == e.status && wx.showModal({
            title: "提示",
            content: "是否要断开该设备",
            success: function(t) {
                t.confirm ? o.disconnect() : t.cancel && console.log("用户点击取消");
            }
        });
    },
    hidedialog: function(o) {},
    upgrade: function(t) {
        var e = this;
        1 == t.currentTarget.dataset.item.status ? this.upgradeData ? o.startOta(this.upgradeData, {
            onMsg: function() {},
            onStart: function() {
                e.setData({
                    showOta: !0
                });
            },
            onProgress: function(o) {
                var t = 1 == o.type ? "发送sdk升级数据" : "发送uboot升级数据";
                e.setData({
                    otaProgress: o.progress,
                    otaMsg: t
                });
            },
            onFinish: function() {
                e.setData({
                    showOta: !1
                }), wx.showModal({
                    title: "提示",
                    content: "升级成功"
                });
            },
            onError: function(o) {
                console.error("升级失败"), console.error(o), e.setData({
                    showOta: !1,
                    otaProgress: 0
                }), wx.showModal({
                    title: "提示",
                    content: "升级失败:" + o.msg
                });
            }
        }) : wx.showToast({
            title: "请先选择文件",
            icon: "none"
        }) : wx.showToast({
            title: "设备未连接",
            icon: "none"
        });
    },
    onLoad: function() {
        o.init();
        var t = {};
        t.onFound = this.onFound;
        t.onConnection = this.onConnection;
        t.onCmdReceive = this.onCmdReceive;
        this.callback = t;
        o.addCallback(t);
        console.error("version-------\x3e0.0.8");
    },
    onUnload: function() {
        o.removeCallback(this.callback);
    },
    onFound: function(t) {
        var e = o.getConnectedDevice();
        t.forEach(function(o) {
            o.status = e && e.deviceId == o.deviceId ? 1 : 0;
        }), this.setData({
            devices: t
        });
    },
    onConnection: function(t) {
        t.status == o.CONNECT_STATUS_CONNECTED ? (wx.hideLoading({
            success: function(o) {}
        }), wx.showToast({
            title: "连接成功",
            icon: "none"
        }), this.onFound(this.data.devices)) : t.status == o.CONNECT_STATUS_DISCONNECTED ? (wx.showToast({
            title: "连接已断开",
            icon: "none"
        }), this.onFound(this.data.devices)) : t.status == o.CONNECT_STATUS_FAILED && (wx.hideLoading({
            success: function(o) {}
        }), wx.showToast({
            title: "连接失败",
            icon: "none"
        }));
    },
    onCmdReceive: function(e) {
        194 == e.opCode && (console.error("收到推送通知 --》" + JSON.stringify(e)), t > 2 ? (t = 0, 
        o.openOrCloseAdvInfoUpdate(!1, null)) : t += 1);
    },
    scan: function(t) {
        var e = wx.getSystemInfoSync();
        console.error(e), "android" != e.platform || e.locationAuthorized ? "android" != e.platform || e.locationEnabled ? o.startScan({
            success: function(o) {},
            fail: function(o) {
                console.error(o), o.errCode && 10001 == o.errCode ? wx.showToast({
                    title: "蓝牙未打开",
                    icon: "none"
                }) : wx.showToast({
                    title: "发现设备失败",
                    icon: "none"
                });
            }
        }) : wx.showToast({
            title: "请打开位置信息(GPS)",
            icon: "none"
        }) : wx.showToast({
            title: "请授予微信位置权限(GPS)",
            icon: "none"
        });
    },
    readFile: function(t) {
        var e = this, n = wx.getFileSystemManager(), i = t.path, s = n.openSync({
            filePath: i
        }), a = new Uint8Array(t.size);
        n.read({
            fd: s,
            arrayBuffer: a.buffer,
            length: t.size,
            success: function(n) {
                var i = 0;
                a.forEach(function(o) {
                    i += o;
                }), e.setData({
                    file: t,
                    fileSize: t.size,
                    fileCrc: i
                }), e.upgradeData = a, o.log("------------读取文件成功------------");
            },
            fail: function(o) {
                wx.showToast({
                    title: "文件读取失败",
                    icon: "none"
                });
            }
        });
    },
    choseFile: function(o) {
        var t = this;
        wx.chooseMessageFile({
            count: 1,
            type: "file",
            success: function(o) {
                var e = o.tempFiles[0];
                t.readFile(e);
            },
            fail: function(o) {
                console.error(o);
            }
        });
    },
    getTargetInfo: function(t) {
        o.getTargetInfo(1 << 17, null);
    }
});