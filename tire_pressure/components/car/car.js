let app = getApp()
Component({
  mixins: [],
  options: { 
    addGlobalClass: true,
  },
  data: {
    wheels:[], //barometric_pre 判断是否绑定
    index: null,
    displayModal: false,
    longIndex: -1,
    lang: app.globalData.lang
  },
  properties: {
    unit: String,
    TempUnitIndex: Number,
    ylxVal: Number,
    ylsVal: Number
  },
  lifetimes:{
    attached(){
      // this.data.lang = this.props.lang
      // this.$page.car = this
      this.getDevFromStorage()
      
    }
  },
  methods: {
    getDevFromStorage(){
      //先获取serialNum
      let serialNum = app.globalData.serialNum
      let carData = wx.getStorageSync(serialNum+'car');
      console.log("carData...",carData);
      console.log("serialNumCar...",serialNum);
      if(carData){
        let wheels = carData;
        // wheels.map((item)=>{
        //   item.temp = '--'
        //   item.pressure_value = '--'
        //   return item
        // })
        console.log("carWheels...",wheels);
        this.setData({wheels: wheels})
      }else{
        let wheels = [
          {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true,replace: false, mac:''},
          {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true,replace: false, mac:''},
          {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true,replace: false, mac:''},
          {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true ,replace: false, mac:''}
        ]
        this.setData({wheels: wheels})
        wx.setStorageSync( serialNum+'car', wheels)
      }
    },
    clickWheel(e){
      let lang = this.data.lang
      let id = e.currentTarget.id ;
      //判断是否换胎
      if(this.data.wheels[id]['replace']){
        this.tireChange(id)
        return 
      }
      //已绑定(显示删除)
      if(!this.data.wheels[id]['barometric_pre']){
        wx.showModal({
          title: lang['deleteOrNot'],
          success: (res) => {
            if(res.confirm){ this.deleteWheels(id) }
          },
        });
        return 
      }
      this.data.index = id;
      this.setData({displayModal: true})
    },
    deleteWheels(id){
      let wheels = this.data.wheels
      let obj = {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true,replace: false, mac:''}
      wheels[id] = obj;
      this.setData({wheels});
      //更新缓存
      this.setStorFun(wheels)
    },
    longClick(e){
      let id = e.currentTarget.id ;
      let wheels = this.data.wheels
      wheels.map((item)=>{
        item.replace = true
      })
      console.log(wheels);
      this.setData({
        wheels: wheels,
        longIndex: id
      })
    },

    tireChange(id){
      let wheels = this.data.wheels
      let longIndex = this.data.longIndex;
      wheels.map((item)=>{ item.replace = false })
      if(id != longIndex){
        let temp = wheels[longIndex]
        wheels[longIndex] = wheels[id]
        wheels[id] = temp;
        //存入缓存
        this.setStorFun(wheels)
      }
      this.setData({
        wheels: wheels,
        longIndex: -1
      })
    },
    onCloseModal(){
      this.setData({displayModal: false})
    },
    handBind(e){
      console.log("handBind...",e.detail);
      let index = this.data.index;
      let mac = e.detail;
      //判断自动搜索
      if(mac == -1){
        // this.props.onAutoBind(index);
        this.triggerEvent('onAutoBind',index)
        return 
      }
      this.addBindDev(mac);
    },
    addBindDev(mac){
      let index = this.data.index;
      let wheels = this.data.wheels;
      // 如果index 为null 可能不是点击的当前这个车型
      if(index == null){ return }
      wheels[index]['barometric_pre'] = false;
      wheels[index]['mac'] = mac;
      this.setData({ wheels: wheels })
      console.log("wheels11..",wheels);
      //存入缓存
      this.setStorFun(wheels)
    },
    setStorFun(wheels){
      let serialNum = app.globalData.serialNum
      wx.setStorageSync(serialNum+'car', wheels );
    },
    // 缓存设备最后一次数据
    setStorageLastData(){
      this.setStorFun(this.data.wheels)
    },
    // checkDevStatus(){
    //   console.log('check....');
    //   let wheels = this.data.wheels
    //   wheels.forEach((item,index)=>{
    //     //绑定过的设备
    //     if(!item.barometric_pre){
    //       if(item.time){
    //         let now = Math.floor(new Date().getTime()/1000);
    //         let diff = now - Number(item.time);
    //         if(diff > 30){
    //           item['temp'] = '--'
    //           item['pressure_value'] = '--'
    //           wheels[index] = item
    //         }
    //       }else{
    //         item['temp'] = '--'
    //         item['pressure_value'] = '--'
    //         wheels[index] = item
    //       }
          
    //     }
    //   })
    //   this.setData({wheels})
    // },
    conversion(oldPU,newPU,oldTU,newTU){
      console.log('conversion....');
      let wheels = this.data.wheels
      let newWheels = app.conversion(oldPU,newPU,oldTU,newTU,wheels);
      this.setData({wheels: newWheels})
    },
    reportData(data,autoBind){
      let mac = data['mac'];
      let i = -1;
      let wheels = this.data.wheels
      wheels.forEach((item,index)=>{
        if(item['mac'] == mac){  i = index  }
      })
      console.log("autoBind..",autoBind);
      //自动bind_dev 如果index 为null 可能不是绑定的当前这个车型
      if(autoBind && this.data.index != null){
        //判断列表是否存在该mac
        if(i != -1){
          let obj = {name:'bind_dev', icon:'wheel', barometric_pre: true ,temp: '--', pressure_value:'--', low: true,replace: false, mac:''}
          wheels[i] = obj;
          this.setData({ wheels: wheels })
        }else{
          // this.data.index = Number(mac.substr(1,1))
        }
        console.log("car...",i);
        this.addBindDev(mac);
        return
      }
      //接收数据，如果不存在改设备(mac) return
      if(i == -1){ return }
      console.log("wheels11..",wheels);
      //判断是否绑定
      if(wheels[i] == undefined || wheels[i]['barometric_pre']){ return }
      let pressValue = data['pressValue']; //单位是pa 需转为kpa
      wheels[i]['pressure_value']= (pressValue/1000).toFixed(2); 
      // wheels[i]['temp'] = (data['tempVal']*0.01).toFixed(2);
      wheels[i]['temp'] = data['tempVal'];
      //增加时间字段
      wheels[i]['time'] = Math.floor(new Date().getTime()/1000)
      this.setData({ wheels: wheels })
    },
  },
});
