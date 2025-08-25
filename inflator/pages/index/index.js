import  * as ble from '../../utils/ble';
// 获取应用实例
const app = getApp()

Page({
  data: {
    cdStatus:['未充电','充电中','已充满'], //充电状态
    cdStatusindex: 0, //充电状态
    expStatus:['无','马达异常','传感器异常','充电异常'], //异常状态
    expStatusindex: 0,
    cheerSw: false, //打气
    lightSw: false, //指示灯
    model:["自由模式","球","汽车","摩托车","自行车"],
    modelIndex: 0,
    unit:[
      {name:'KPA',val: '00'},
      {name:'PSI',val: '01'},
      {name:'BAR',val: '02'}
    ],
    unitIndex: 2,
    //每种模式对应不同单位的数字范围及不同单位的默认值
    modelMM:[
      [
        {minVal:'20',maxVal: '827',defaultVal: 69},
        {minVal:'3',maxVal: '120',defaultVal: 10},
        {minVal:'0.2',maxVal: '8.3',defaultVal: 0.7}
      ],
      [
        {minVal:'28',maxVal: '110',defaultVal: 55},
        {minVal:'4',maxVal: '16',defaultVal: 8},
        {minVal:'0.3',maxVal: '1.1',defaultVal: 0.5}
      ],
      [
        {minVal:'180',maxVal: '350',defaultVal: 250},
        {minVal:'26',maxVal: '51',defaultVal: 36},
        {minVal:'1.8',maxVal: '3.5',defaultVal: 2.5}
      ],
      [
        {minVal:'180',maxVal: '300',defaultVal: 240},
        {minVal:'26',maxVal: '44',defaultVal: 35},
        {minVal:'1.8',maxVal: '3',defaultVal: 2.4}
      ],
      [
        {minVal:'207',maxVal: '448',defaultVal: 310},
        {minVal:'30',maxVal: '65',defaultVal: 45},
        {minVal:'2.1',maxVal: '4.5',defaultVal: 3.1}
      ]
    ],
    pressure: 0.7, //压力值
    ylz: '00010d54', //压力转换值（单位Pa）
    electric: 100, //电量
    picVal:0.7, //slider压力设置值
    curYLZ: 0 , //当前压力值
    flag: true ,
    swFlag: false,
   },
 
  onLoad() {
    wx.showLoading({title: '正在查找设备' })
    let devId = wx.getStorageSync('did');
    console.log("devId...",devId)
    if(devId){
      app.globalData.did = devId;
      // 初始化蓝牙
      ble.initBle(this,true);
    }else{
      // 初始化蓝牙
      ble.initBle(this);
    }
    let wHeight = wx.getSystemInfoSync().windowHeight;
    let wWidth = wx.getSystemInfoSync().windowWidth
    let rate =  wWidth / 750;
    let contentHeight = wHeight - 500*rate
    this.setData({contentHeight: contentHeight+"px"})
  },
  
  cheerUpSw(e){
    let v = e.detail.value;
    console.log("cheerUpSw...",v)
    this.setData({cheerSw: v})
    this.sendCmd();
    this.setData({swFlag: true})
    let that = this;
    setTimeout(() => {
      that.setData({swFlag: false})
    }, 1000);
  },
  lightSw(e){
    let v = e.detail.value;
    this.setData({lightSw: v})
    console.log("lightSw...",v)
    this.sendCmd();
  },
  sendCmd(){
    let mode = '0' + this.data.modelIndex;
    let dw = this.data.unit[this.data.unitIndex]['val'];
    let ylz = this.data.ylz;
    let cheerSw = '0'+Number(this.data.cheerSw);
    let lightSw = '0'+Number(this.data.lightSw);
    let str = mode + dw + ylz + cheerSw + lightSw;
    ble.writeBLECharacteristicValue(str);
    this.data.flag = false;
    let that = this;
    clearTimeout(this.data.sendtimer)
    this.data.sendtimer=setTimeout(() => {
      that.data.flag = true
    }, 2000);
  },
  bindPickerChange(e){
    let index = e.detail.value;
    console.log(index)
    if(index == 1 || index == 4){
      this.setData({unitIndex: 1})
    }else{
      this.setData({unitIndex: 2})
    }
    let uIndex = this.data.unitIndex;
    let dv = this.data.modelMM[index][uIndex]['defaultVal']
    this.setData({modelIndex: index, picVal: dv,pressure:dv})
    this.transformation(dv);
  },
  bindPickerUnit(e){
    let index = e.detail.value;
    let mIndex = this.data.modelIndex;
    let dv = this.data.modelMM[mIndex][index]['defaultVal'];
    this.setData({unitIndex: index, picVal: dv,pressure:dv});
    this.transformation(dv);
  },
  pressure(e){
    let v = e.detail.value;
    console.log("pressure...",v);
    if(this.data.unitIndex == 2){
      v = (e.detail.value).toFixed(1)
    }
    this.setData({pressure: v})
    this.transformation(v)
  },
  pressureIng(e){
    let v = e.detail.value;
    if(this.data.unitIndex == 2){
      v = (e.detail.value).toFixed(1)
    }
    this.setData({pressure: v})
  },
  transformation(v){
    let index = this.data.unitIndex;
    let dw = this.data.unit[index]['name'];
    let val = 0;
    // 都转换成pa来传送
    if(dw == 'PSI'){
      // 1 磅力/平方英寸(psi)=6894.757 帕斯卡(pa)
      val = Math.round(v * 6894.757)
    }
    if(dw == 'BAR'){
      // 1 巴(bar)=100000 帕斯卡(pa)
      val = Math.round(v * 100000)
    }
    if(dw == 'KPA'){
      // 1 千帕(kpa)=1000 帕斯卡(pa)
      val = Math.round(v * 1000)
    }
    let str16 = val.toString(16)
    let strVal = str16.padStart(8,'0')
    console.log("strVal...", strVal)
    this.setData({ylz: strVal});
    this.sendCmd();
  },
  showConnect(){
    let searchmask = this.selectComponent("#searchmask")
    searchmask.setData({
      mask: true,
      devIndex: null
    });
  },
  // 刷新
  refresh(){
    console.log("refresh........")
    ble.refresh(this)
  },
  onReady(){
    // 02  12  000025D0  000020CF  000ABCE0  00 64 00 00
    // let str = "0212000025D0000020CF000ABCE0001e0000"
    // let str = "00 11 000186A0 00000000 000186A0 02 00 C8 01"
    // let str = "0011000186A000000000000186A00200C801"
    // this.backData(str);
  },
  backData(data){
    if(!this.data.flag){ return }
    // 0212000025D0000020CF000ABCE000640000
    let modelChart = data.substr(0,2);//模式
    let dwChart = data.substr(2,2);//单位
    let curDw = dwChart.substr(0,1);//当前单位
    let zyDw = dwChart.substr(1,1); //自由模式单位
    let zyYLX = data.substr(4,8); //自由模式目标压力
    let curYLZ = data.substr(12,8); //当前压力值
    let mbYLZ = data.substr(20,8); //目标压力值
    let status = data.substr(28,2); //状态
    let dqStatus = Boolean(status & 1);//打气状态
    let cdStatus1 = Boolean(status & 2);//充电状态 0：未充电 1：充电中 2：已充满
    let cdStatus2 = Boolean(status & 4);//充电状态
    let cdStatus = 0;
    if(cdStatus1 && !cdStatus2){ cdStatus = 1 }
    if(cdStatus1 && cdStatus2){ cdStatus = 2 }
    let zmStatus = Boolean(status & 8);//照明状态
    let pwoer = data.substr(30,2); //电量
    let temp = data.substr(32,2); //温度
    let error = data.substr(34,2); //异常状态

    this.setData({
      modelIndex: Number(modelChart),
      unitIndex: curDw,
      pressure: this.paToUnit(parseInt(mbYLZ,16),curDw),
      picVal: this.paToUnit(parseInt(mbYLZ,16),curDw),
      curYLZ: this.paToUnit(parseInt(curYLZ,16),curDw),
      cheerSw: dqStatus, //打气
      lightSw: zmStatus, //指示灯
      cdStatusindex: cdStatus,
      electric:  parseInt(pwoer,16),
      expStatusindex: parseInt(error,16),
    })
  },
  paToUnit(v,i){
    console.log("i...",i)
    let dw = this.data.unit[i]['name'];
    let val = 0;
    // 都转换成pa来传送
    if(dw == 'PSI'){
      // 1 磅力/平方英寸(psi)=6894.757 帕斯卡(pa)
      val = Math.floor(v / 6895)
    }
    if(dw == 'BAR'){
      // 1 巴(bar)=100000 帕斯卡(pa)
      // val = Math.round(v / 100000)
      val =(v / 100000).toFixed(1)
    }
    if(dw == 'KPA'){
      // 1 千帕(kpa)=1000 帕斯卡(pa)
      val = Math.round(v / 1000)
    }
    return val;
  },

})
