module.exports = {
  apps: [
    {
      name: "cookie-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 9002",
      cwd: "C:/Users/Ronny M PC/Documents/Cookie clicker Telegramm",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
