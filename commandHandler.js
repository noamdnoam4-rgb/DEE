const fs = require('fs');
const AsciiTable = require('ascii-table');
const table = new AsciiTable()
  .setHeading('Commands', 'Stats')
  .setBorder('|', '=', "0", "0");

module.exports = (client) => {
  fs.readdirSync('./commands/prefix/').forEach(dir => {
    const files = fs.readdirSync(`./commands/prefix/${dir}/`).filter(file => file.endsWith('.js'));

    if (!files || files.length <= 0) {
      return console.log(`[ERROR] | Commands - 0 in ${dir}`);
    }

    files.forEach(file => {
      const command = require(`../commands/prefix/${dir}/${file}`);
      if (command) {
        client.commands.set(command.name, command);
        if (command.aliases && Array.isArray(command.aliases)) {
          command.aliases.forEach(alias => {
            client.aliases.set(alias, command.name);
          });
        }
        table.addRow(file, '✅');
      } else {
        table.addRow(file, '⛔');
      }
    });
  });

  console.log(table.toString());
};
