const { defineConfig } = require('@playwright/test');

module.exports=defineConfig({
  testDir:'./tests',
  testMatch:'**/*.spec.js',
  workers:1,
  timeout:20000,
  use:{
    baseURL:'http://127.0.0.1:3000',
    timezoneId:'Asia/Kolkata',
    launchOptions:process.env.PW_CHROMIUM ? {
      executablePath:process.env.PW_CHROMIUM,args:['--disable-dev-shm-usage']
    } : {}
  },
  webServer:{
    command:'node server.mjs',
    url:'http://127.0.0.1:3000/api/status',
    env:{SPOONACULAR_API_KEY:'',HOST:'127.0.0.1',PORT:'3000'},
    reuseExistingServer:false
  }
});
