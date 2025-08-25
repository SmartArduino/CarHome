// import * as comm from '/utils/comm.js'
let app = getApp();
Page({
  data: {
    zd: false,
    zdDefault: false, //默认
    unit: ['PSI','KPA','BAR'],
    unitIndex: 1,
    unitIndexDefault: 1, //默认
    TempUnit: ['℃','℉'],
    TempUnitIndex: 0,
    TempUnitIndexDefault: 0, //默认
    ylsVal: 387.6,
    ylsValDefault: 387.6, //默认
    ylsRangArr:[
      {min: 40.6,max: 92.8, step: 0.5},
      {min: 285.6,max: 652.8,step: 3.67},
      {min: 2.8,max: 6.4,step: 0.1}
    ],
    ylxVal: 183.6,
    ylxValDefault: 183.6, //默认
    ylxRangArr:[
      {min: 14.5,max: 36.3,step: 1.5},
      {min: 102,max: 255,step: 1.53},
      {min: 1,max: 2.5,step: 0.1}
    ],
    lang: app.globalData.lang
  },
  onLoad() {
    // 获取缓存数据
    this.getConfigData();
  },
  getConfigData(){
    let serialNum = app.globalData.serialNum
    let obj = wx.getStorageSync(serialNum+'config')
    console.log('obj..',obj);
    if(obj){
      // let configObj = obj.configObj
      let configObj = obj
      this.setData({
        zd: configObj.zd,
        unitIndex: configObj.unitIndex,
        TempUnitIndex: configObj.TempUnitIndex,
        ylsVal: configObj.ylsVal,
        ylxVal: configObj.ylxVal,
      })
    }else{
      this.pageDataToStorage()
    }
  },
  onShow() {
    
  },
  ylsFun(e){
    let v = e.detail.value;
    v = v.toFixed(2)
    this.setData({ylsVal:v})
    if(e.type == 'change'){
      //send
      this.pageDataToStorage()
    }
  },
  ylxFun(e){
    let v = e.detail.value;
    v = v.toFixed(2)
    this.setData({ylxVal:v})
    if(e.type == 'change'){
      //send
      this.pageDataToStorage()
    }
  },
  zdChange(e){
    let v = e.detail.value;
    this.data.zd = v
    this.pageDataToStorage()
  },
  ylChange(e){
    let v = e.detail.value;
    let unitIndex = this.data.unitIndex;
    this.convertUnit(unitIndex,v)
    this.setData({unitIndex: v})
    this.pageDataToStorage()
  },
  convertUnit(i,tar_i){
    if(i == tar_i){ return }
    // ['PSI','KPA','BAR']
    let ylsVal = Number(this.data.ylsVal);
    let ylxVal = Number(this.data.ylxVal);
    console.log('ylsVal..1',ylsVal);
    console.log('ppp..1',i+"..."+tar_i);
    console.log('ylxVal..1',ylxVal);
    // psi 转 kpa (1 磅力/平方英寸(psi)=6.894757 千帕(kpa))
    if(i == 0 && tar_i == 1){
      ylsVal = ylsVal * 6.894757
      ylxVal = ylxVal * 6.894757
    }
    // psi 转 BAR (1 磅力/平方英寸(psi)=0.06894757 巴(BAR))
    if(i == 0 && tar_i == 2){
      ylsVal = ylsVal * 0.06894757
      ylxVal = ylxVal * 0.06894757
    }
    // kpa 转 psi (1 千帕=0.1450377 磅力/平方英寸)
    if(i == 1 && tar_i == 0){
      ylsVal = ylsVal * 0.1450377
      ylxVal = ylxVal * 0.1450377
    }
    // kpa 转 BAR (1 千帕=0.01 巴)
    if(i == 1 && tar_i == 2){
      ylsVal = ylsVal * 0.01
      ylxVal = ylxVal * 0.01
    }
    //BAR 转 kap 1 = 100kpa
    if(i == 2 && tar_i == 1){
      ylsVal = ylsVal * 100
      ylxVal = ylxVal * 100
    }
    //BAR 转 psi
    if(i == 2 && tar_i == 0){
      ylsVal = ylsVal * 14.5038
      ylxVal = ylxVal * 14.5038
    }
    console.log('ylsVal..',ylsVal);
    console.log('ylxVal..',ylxVal);
    this.setData({
      ylsVal: ylsVal.toFixed(2),
      ylxVal: ylxVal.toFixed(2)
    })
  },
  tempChange(e){
    let v = e.detail.value;
    this.setData({ TempUnitIndex: v })
    this.pageDataToStorage()
  },
  //缓存数据
  pageDataToStorage(){
    let zd = this.data.zd;
    let unitIndex = this.data.unitIndex;
    let TempUnitIndex = this.data.TempUnitIndex
    let ylsVal = this.data.ylsVal //上限
    let ylxVal = this.data.ylxVal //下限
    let configObj = {zd: zd,unitIndex: unitIndex,TempUnitIndex: TempUnitIndex,ylsVal: ylsVal,ylxVal: ylxVal}
    // console.log('configObj...',configObj);
    let serialNum = app.globalData.serialNum;
    wx.setStorageSync( serialNum+'config', configObj );
  },
  recover(){
    let zd = this.data.zdDefault;
    let unitIndex = this.data.unitIndexDefault;
    let TempUnitIndex = this.data.TempUnitIndexDefault
    let ylsVal = this.data.ylsValDefault //上限
    let ylxVal = this.data.ylxValDefault //下限 
    this.setData({
      zd: zd,
      unitIndex: unitIndex,
      TempUnitIndex: TempUnitIndex,
      ylsVal: ylsVal,
      ylxVal: ylxVal
    })
    this.pageDataToStorage();
  },
});
