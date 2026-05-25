const { Routes, REST } = require('discord.js');
const fs = require('fs');
const { TOKEN, CLIENT_ID, GUILD_ID } = require("../config.json");

const AsciiTable = require('ascii-table');
const table = new AsciiTable().setHeading('Slash Commands', 'Stats').setBorder('|', '=', "0", "0");

const rest = new REST({ version: '10' }).setToken(TOKEN);

module.exports = (client) => {

    const slashCommands = [];
    fs.readdirSync('./commands/slashCommands').forEach(async dir => {
        const files = fs.readdirSync(`./commands/slashCommands/${dir}/`).filter(file => file.endsWith('.js'));

        for (const file of files) {
            const slashCommand = require(`../commands/slashCommands/${dir}/${file}`);
            slashCommands.push({
                name: slashCommand.name,
                description: slashCommand.description,
                description_localizations: slashCommand.description_localizations || {},
                type: slashCommand.type,
                options: slashCommand.options ? slashCommand.options : null,
            });

            if (slashCommand.name) {
                client.slashCommands.set(slashCommand.name, slashCommand);
                table.addRow(file.split('.js')[0], '✅');
            } else {
                table.addRow(file.split('.js')[0], '⛔');
            }
        }
    });

    console.log(table.toString());

    (async () => {
        try {
            await rest.put(Routes.applicationCommands(client.config.CLIENT_ID), { body: slashCommands });
            console.log('Slash Commands • Registered Globally');
            console.log('Command Permissions • Set');
        } catch (error) {
            console.log(`[ERROR] | ${error}`);
        }
    })();
};
