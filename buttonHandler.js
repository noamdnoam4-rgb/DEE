const fs = require('fs');
var AsciiTable = require('ascii-table')
var table = new AsciiTable()
table.setHeading('Buttons', 'Stats').setBorder('|', '=', "0", "0")

module.exports = (client) => {
  const buttonCommands = [];
  fs.readdirSync('./commands/buttons/').forEach(async dir => {
    const files = fs.readdirSync(`./commands/buttons/${dir}/`).filter(file => file.endsWith('.js'));

    for (const file of files) {
      const buttonCommand = require(`../commands/buttons/${dir}/${file}`);
      buttonCommands.push({
        name: buttonCommand.name
      })

      if (buttonCommand.name) {
        client.buttons.set(buttonCommand.name, buttonCommand)
        table.addRow(file.split('.js')[0], '✅')
      } else {
        table.addRow(file.split('.js')[0], '⛔')
      }
    }

  });
  console.log(table.toString());
};
