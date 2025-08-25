// components/set.js
let app =  getApp();
Component({
    /**
     * 组件的属性列表
     */
    options: {
        addGlobalClass: true,
    },
    properties: {
        customize:{
            type:Object,
            value:{}
        },
        lang:{
          type:Object,
          value:{}
        }
    },

    /**
     * 组件的初始数据
     */
    data: {
        rgb: '0,255,255',
        itemIndex: 100,
        frequency: Date.now(),  // 发送频次限制
    },
    attached(){
        let sysinfo = wx.getSystemInfoSync();
        let screenWith = sysinfo.windowWidth;
        let rate = screenWith / 750;
        let roundColor = 450 * rate;//外圆
        let minRoundColor = 320 * rate;//内圆
        //外圆跟内圆差的1/4
        let halfDiff = (roundColor - minRoundColor) / 4;
        this.setData({
            screenWith: screenWith,
            rate: rate,
            roundColor: roundColor,
            minRoundColor: minRoundColor,
            circlePos: roundColor / 2,//圆心位置
            top: roundColor / 2 - 13,//初始滑动圆圈位置
            left: halfDiff - 13, //初始滑动圆圈位置
            halfDiff: halfDiff,
            customize: this.properties.customize
          })
    },
    /**
     * 组件的方法列表
     */
    methods: {
        roundColor(e){
            // console.log(e);
            let offsetLeft = e.currentTarget.offsetLeft;
            // 自定义头部导航栏需要加其高度
            let offsetTop = e.currentTarget.offsetTop
            let pageX = e.touches[0].pageX;
            let pageY = e.touches[0].pageY;
            let top = pageY-offsetTop;
            let left = pageX-offsetLeft;
            this.posHandler(left,top)
        },
        posHandler(x, y, f = false) {
            let circlePos = this.data.circlePos;
            let smallBj = this.data.minRoundColor / 2;
            let diffX = x - circlePos;
            let diffy = y - circlePos;
            let halfDiff = this.data.halfDiff;
            let dis = smallBj + halfDiff
            let j = this.computerAngel(diffX, diffy);
            console.log(j);
            j = 360 - j;
            this.hsvToXY(j, dis);
            // 发送数据
            // this.sendDataToApp(j)
          },
          computerAngel(x, y) {
            let j = 0;
            if (x > 0 && y > 0) {
              let angel = Math.atan(y / x)
              j = this.htoj(angel);
            }
            if (x < 0 && y > 0) {
              let angel = Math.PI - Math.abs(Math.atan(y / x))
              j = this.htoj(angel);
            }
            if (x < 0 && y < 0) {
              let angel = Math.PI + Math.abs(Math.atan(y / x))
              j = this.htoj(angel);
            }
            if (x < 0 && y == 0) {
              j = 180;
            }
            if (x > 0 && y < 0) {
              let angel = 2 * Math.PI - Math.abs(Math.atan(y / x))
              j = this.htoj(angel);
            }
            return j;
          },
          htoj(h) {
            let j = h * 180 / Math.PI;
            return j;
          },
          jtoh(j) {
            let h = j * Math.PI / 180;
            return h;
          },
          hsvToXY(j, s) {
            // 逆时针
            let circlePos = this.data.circlePos - 13;
            let x;
            let y;
            if (j < 90) {
              let angel = j;
              let h = this.jtoh(angel);
              let px = s * Math.cos(h)
              x = circlePos + Number(px);
              let py = s * Math.sin(h);
              y = circlePos - Number(py);
            }
            if (j == 90) {
              x = circlePos;
              y = circlePos - s;
            }
            if (j > 90 && j < 180) {
              let angel = 180 - j;
              let hu = this.jtoh(angel);
              let sx = s * Math.cos(hu);
              x = (circlePos - Number(sx));
              let sy = s * Math.sin(hu);
              y = (circlePos - Number(sy));
            }
            if (j == 180) {
              x = circlePos - s
              y = circlePos
            }
            if (j > 180 && j < 270) {
              let angel = j - 180;
              let hu = this.jtoh(angel);
              let sx = s * Math.cos(hu);
              x = (circlePos - Number(sx));
              let sy = s * Math.sin(hu);
              y = (circlePos + Number(sy));
            }
            if (j == 270) {
              x = circlePos
              y = circlePos + s
            }
            if (j > 270 && j < 360) {
              let angel = 360 - j;
              let hu = this.jtoh(angel);
              let sx = s * Math.cos(hu);
              x = (circlePos + Number(sx));
              let sy = s * Math.sin(hu);
              y = (circlePos + Number(sy));
            }
            if (j == 360) {
              x = circlePos + s
              y = circlePos
            }
            this.setData({
              top: y,
              left: x,
              h:j
            })
            this.setRgb();
        },
        //设置色环中心颜色
        setRgb(){
            let hsvToRgbV = this.hsvToRgb([this.data.h, 100, 100])
            let rgb = hsvToRgbV[0] + "," + hsvToRgbV[1] + "," + hsvToRgbV[2]
            this.setData({ rgb: rgb })
            let itemIndex = this.data.itemIndex
            if(itemIndex != 100){
              let customize = this.data.customize
              customize[itemIndex]['color'] = rgb;
              this.setData({customize: customize})
            }
            this.triggerEvent('setRgbBg',rgb);
            this.sendDataToApp(hsvToRgbV)
        },
        sendDataToApp(rgbArr){
          // 当前毫秒数 ，限制频次
          let t = Date.now();
          let et = this.data.frequency;
          if ((t - et) < 200) {  return }
          let r = Number(rgbArr[0]).toString(16);
          let g = Number(rgbArr[1]).toString(16);
          let b = Number(rgbArr[2]).toString(16);
          r = r.length == 1 ? "0"+r : r;
          g = g.length == 1 ? "0"+g : g;
          b = b.length == 1 ? "0"+b : b;
          let rgb16 = r+g+b;
          let fqColorNum = app.globalData.fqColorNum;
          let str = "7E0705"+fqColorNum+rgb16+"00EF";
          // console.log("changeFg...",str)
          app.writeBLECharacteristicValue(str)
          this.setData({ frequency: t });
        },
        hsvToRgb(arr) {
            var h = arr[0], s = arr[1], v = arr[2];
            h = h == 360 ? 0 : h;
            s = s / 100;
            v = v / 100;
            var r = 0, g = 0, b = 0;
            var i = parseInt((h / 60) % 6);
            var f = h / 60 - i;
            var p = v * (1 - s);
            var q = v * (1 - f * s);
            var t = v * (1 - (1 - f) * s);
            switch (i) {
                case 0:
                r = v; g = t; b = p;
                break;
                case 1:
                r = q; g = v; b = p;
                break;
                case 2:
                r = p; g = v; b = t;
                break;
                case 3:
                r = p; g = q; b = v;
                break;
                case 4:
                r = t; g = p; b = v;
                break;
                case 5:
                r = v; g = p; b = q;
                break;
                default:
                break;
            }
            r = parseInt(r * 255.0)
            g = parseInt(g * 255.0)
            b = parseInt(b * 255.0)
            return [r, g, b];
        },
        rgbToHsv(arr) {
            var h = 0, s = 0, v = 0;
            var r = arr[0], g = arr[1], b = arr[2];
            arr.sort(function (a, b) {
              return a - b;
            })
            var max = arr[2]
            var min = arr[0];
            v = max / 255;
            if (max === 0) {
              s = 0;
            } else {
              s = 1 - (min / max);
            }
            if (max === min) {
              h = 0;//事实上，max===min的时候，h无论为多少都无所谓
            } else if (max === r && g >= b) {
              h = 60 * ((g - b) / (max - min)) + 0;
            } else if (max === r && g < b) {
              h = 60 * ((g - b) / (max - min)) + 360
            } else if (max === g) {
              h = 60 * ((b - r) / (max - min)) + 120
            } else if (max === b) {
              h = 60 * ((r - g) / (max - min)) + 240
            }
            h = parseInt(h);
            s = parseInt(s * 100);
            v = parseInt(v * 100);
            return [h, s, v]
        },
        clickItm(e){
            // console.log(e.currentTarget.dataset.i);
            let i = e.currentTarget.dataset.i;
            let customize = this.data.customize
            let rgb = customize[i]['color'];
            console.log(rgb)
            this.setData({itemIndex: i});
            this.getExternal(rgb);
        },
        getExternal(arr){
            let arrNew = arr.split(',');
            let hsvArr=this.rgbToHsv([arrNew[0],arrNew[1],arrNew[2]]);
            // console.log("arrNew2:",arrNew);
            this.setData({
                R:arrNew[0],
                G:arrNew[1],
                B:arrNew[2],
                rgb: arrNew[0]+","+arrNew[1]+","+arrNew[2]
            })
            // this.hsvToXY(hsvArr[0],hsvArr[1]);
            let smallBj = this.data.minRoundColor / 2;
            let halfDiff = this.data.halfDiff;
            let dis = smallBj + halfDiff
            this.hsvToXY(hsvArr[0], dis);
        },
        saveBtn(){
            this.triggerEvent('setSave',this.data.customize);
        }
    }
})
