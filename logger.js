const chalk = require('chalk');
const moment = require('moment');
moment.locale('fr');

/**
 * Système de logging centralisé pour SanaProtect
 * Fournit des méthodes cohérentes pour tous les types de logs
 */
class Logger {
    constructor() {
        this.levels = {
            ERROR: { color: chalk.red, prefix: '❌', priority: 0 },
            WARN: { color: chalk.yellow, prefix: '⚠️', priority: 1 },
            INFO: { color: chalk.blue, prefix: 'ℹ️', priority: 2 },
            SUCCESS: { color: chalk.green, prefix: '✅', priority: 3 },
            DEBUG: { color: chalk.gray, prefix: '🔍', priority: 4 }
        };
    }

    /**
     * Formate un timestamp pour les logs
     */
    getTimestamp() {
        return moment().format('DD/MM/YYYY HH:mm:ss');
    }

    /**
     * Méthode générique de logging
     */
    log(level, category, message, data = null) {
        const levelInfo = this.levels[level] || this.levels.INFO;
        const timestamp = chalk.gray(`[${this.getTimestamp()}]`);
        const categoryFormatted = chalk.cyan(`[${category.toUpperCase()}]`);
        const prefix = levelInfo.prefix;
        const coloredMessage = levelInfo.color(message);
        
        let logMessage = `${timestamp} ${categoryFormatted} ${prefix} ${coloredMessage}`;
        
        if (data) {
            logMessage += `\n${chalk.gray('Données:')} ${JSON.stringify(data, null, 2)}`;
        }
        
        console.log(logMessage);
    }

    // Méthodes de convenance pour chaque niveau
    error(category, message, data = null) {
        this.log('ERROR', category, message, data);
    }

    warn(category, message, data = null) {
        this.log('WARN', category, message, data);
    }

    info(category, message, data = null) {
        this.log('INFO', category, message, data);
    }

    success(category, message, data = null) {
        this.log('SUCCESS', category, message, data);
    }

    debug(category, message, data = null) {
        this.log('DEBUG', category, message, data);
    }

    // Méthodes spécialisées pour des cas d'usage spécifiques
    
    /**
     * Log pour les événements de bot (ready, guild join/leave, etc.)
     */
    bot(message, data = null) {
        this.info('BOT', message, data);
    }

    /**
     * Log pour les commandes
     */
    command(message, data = null) {
        this.info('COMMAND', message, data);
    }

    /**
     * Log pour les événements Discord
     */
    event(message, data = null) {
        this.info('EVENT', message, data);
    }

    /**
     * Log pour les tickets
     */
    ticket(message, data = null) {
        this.info('TICKET', message, data);
    }

    /**
     * Log pour les giveaways
     */
    giveaway(message, data = null) {
        this.info('GIVEAWAY', message, data);
    }

    /**
     * Log pour les sanctions/modération
     */
    moderation(message, data = null) {
        this.info('MODERATION', message, data);
    }

    /**
     * Log pour les blacklists
     */
    blacklist(message, data = null) {
        this.info('BLACKLIST', message, data);
    }

    /**
     * Log pour les logs vocaux
     */
    voice(message, data = null) {
        this.info('VOICE', message, data);
    }

    /**
     * Log pour les erreurs de permissions
     */
    permission(message, data = null) {
        this.warn('PERMISSION', message, data);
    }

    /**
     * Log pour les erreurs de base de données
     */
    database(message, data = null) {
        this.error('DATABASE', message, data);
    }

    /**
     * Log pour les initialisations
     */
    init(message, data = null) {
        this.success('INIT', message, data);
    }

    /**
     * Log pour les handlers
     */
    handler(message, data = null) {
        this.info('HANDLER', message, data);
    }

    /**
     * Log pour les interactions
     */
    interaction(message, data = null) {
        this.info('INTERACTION', message, data);
    }

    /**
     * Log pour les erreurs critiques qui nécessitent une attention immédiate
     */
    critical(category, message, data = null) {
        const timestamp = chalk.gray(`[${this.getTimestamp()}]`);
        const categoryFormatted = chalk.red.bold(`[${category.toUpperCase()}]`);
        const prefix = '🚨';
        const coloredMessage = chalk.red.bold(message);
        
        let logMessage = `${timestamp} ${categoryFormatted} ${prefix} ${coloredMessage}`;
        
        if (data) {
            logMessage += `\n${chalk.red('Données critiques:')} ${JSON.stringify(data, null, 2)}`;
        }
        
        console.log(logMessage);
        console.log(chalk.red.bold('=' .repeat(80)));
    }
}

// Export d'une instance singleton
module.exports = new Logger();