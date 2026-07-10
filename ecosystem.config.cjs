// ========================================================================================
//                      DARKBLITZ SYSTEMS — PM2 SYSTEM CLUSTER ENGINE
// ========================================================================================

module.exports = {
    apps: [
        {
            name: 'darkblitz-bot-core',
            script: './src/index.js',
            instances: 1,
            exec_mode: 'fork',
            watch: false,
            env: {
                NODE_ENV: 'development'
            },
            env_production: {
                NODE_ENV: 'production'
            },
            max_memory_restart: '350M',
            error_file: './logs/bot-error.log',
            out_file: './logs/bot-out.log',
            time: true
        },
        {
            name: 'darkblitz-billing-api',
            script: './src/server.js',
            instances: 1,
            exec_mode: 'fork',
            watch: false,
            env: {
                NODE_ENV: 'development',
                PORT: 5000
            },
            env_production: {
                NODE_ENV: 'production',
                PORT: 5000
            },
            max_memory_restart: '250M',
            error_file: './logs/api-error.log',
            out_file: './logs/api-out.log',
            time: true
        }
    ]
};
