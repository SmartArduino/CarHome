let app = getApp()
Component({
  mixins: [],
  options: { 
    addGlobalClass: true,
  },
  data: {
    showMenu: true,
    handBindFlag: false,
    lang: app.globalData.lang
  },

  lifetimes:{
    attached(){
      // this.$page.bm = this
    }
  },
  methods: {
    handleClose(){
      // this.props.onCloseModal()
      this.triggerEvent('onCloseModal')
    },
    autoBind(){
      this.handleClose()
      // this.props.onHandBind(-1)
      this.triggerEvent('onHandBind', -1 )
    },
    handBind(){
      this.setData({
        handBindFlag: true
      })
    },
    inpChange(e){
      this.data.inpVal = e.detail.value
    },
    cancel(){
      this.setData({ handBindFlag: false  })
      // this.props.onCloseModal()
      this.handleClose()
    },
    detemine(){
      let inpVal = this.data.inpVal
      this.cancel();
      if(!inpVal){ return }
      // app.globalData.serialNum = inpVal.substr(-6)
      // this.props.onHandBind(inpVal)
      this.triggerEvent('onHandBind', inpVal )
    },
  },
});
