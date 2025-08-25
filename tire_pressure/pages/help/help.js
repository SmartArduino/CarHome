// import * as comm from '/utils/comm.js'
let app = getApp();
Page({
  data: {
    flag: 1,
    lang: app.globalData.lang
  },
  onLoad() {
    
  },
  changeNav(e){
    this.setData({flag: e.currentTarget.id})
  },
});
