module.exports = {
  apps: [{
    name: "cafe-management",
    script: "cmd.exe",
    args: "/c npx tsx server.ts",
    cwd: __dirname,
    watch: false,
    env: {
      NODE_ENV: "production"
    }
  }]
};
