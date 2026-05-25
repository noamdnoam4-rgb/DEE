const fs = require('fs');
const chalk = require('chalk');
const AsciiTable = require('ascii-table');

const table = new AsciiTable();
table.setHeading('Events', 'Stats').setBorder('|', '=', "0", "0");

module.exports = (client) => {
    fs.readdirSync('./events/')
        .filter((file) => file.endsWith('.js')) 
        .forEach((file) => {
            const eventModule = require(`../events/${file}`);
            
            if (!eventModule.name || !eventModule.execute) {
                table.addRow(file, '❌ (Propriétés manquantes)');
                console.warn(chalk.yellowBright(`Le fichier ${file} ne contient pas les propriétés requises (name, execute).`));
                return;
            }

            if (eventModule.start === false) {
                table.addRow(eventModule.name, '❌ (Désactivé)');
                return;
            }

            const once = eventModule.once || false;
            if (once) {
                client.once(eventModule.name, (...args) => eventModule.execute(client, ...args));
            } else {
                client.on(eventModule.name, (...args) => eventModule.execute(client, ...args));
            }

            table.addRow(file, '✅');
        });

    console.log(chalk.greenBright(table.toString()));
};
