import { promises as fs } from "fs";
import { AutocompleteInteraction, ChatInputCommandInteraction, Client, Collection, EmbedBuilder, Events, GatewayIntentBits, Message, MessageFlags, Options, parseEmoji, REST, Routes, SlashCommandBuilder, type SlashCommandOptionsOnlyBuilder } from 'discord.js';
import path from "path";
// importing commands
import dict from "./commands/dict"
import eye from "./commands/react";
import nocurse from "./commands/nocurse";
import count from "./commands/count";
import axios from "axios";

const TOKEN = process.env.TOKEN
const apiUrl = "https://www.sigure.tw/api/dict/jp/search-dict"
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.MessageContent] });
const DB_PATH = path.join(__dirname, "./db.json");


interface Command {
    data: SlashCommandOptionsOnlyBuilder
    execute(interaction: ChatInputCommandInteraction): void;
    autocomplete?(interaction: AutocompleteInteraction): void;
}

const commands = new Collection<string, Command>();

commands.set(dict.data.name, dict)
commands.set(eye.data.name, eye)
commands.set(nocurse.data.name, nocurse)
commands.set(count.data.name, count)


client.on(Events.ClientReady, readyClient => {
    console.log(`Logged in as ${readyClient.user.tag}!`);
});

client.on(Events.InteractionCreate, async interaction => {
    if (interaction.isChatInputCommand()) {
        const command = commands.get(interaction.commandName);

        if (!command) {
            console.error(`No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            } else {
                await interaction.reply({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            }
        }

    }
    if (interaction.isAutocomplete()) {
        const command = commands.get(interaction.commandName);
        if (!command) {
            console.error(`No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            await command.autocomplete!(interaction);
        } catch (error) {
            console.error(error);
        }
    }
});

async function fetchLastMessages(message: Message) {
    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, Record<string, number>>>;
    const guild = guilds[message.guildId!];
    if (!guild[message.author.id]) guild[message.author.id] = { lastDetection: 0, count: 0 };
    if (!guild[message.author.id]["lastDetection"]) guild[message.author.id]["lastDetection"] = 0;
    const lastDetection = guild[message.author.id]["lastDetection"] || 0
    const now = Date.now();
    const author = message.author;
    const channel = message.channel;
    const option = lastDetection !== 0 ? { limit: 100, before: message.id, after: lastDetection.toString() } : { limit: 100, before: message.id };
    const messages = Array.from((await channel.messages.fetch(option)).filter(msg => msg.author === author && now - msg.createdTimestamp < 10000).values()).reverse();
    let content = "";
    for (const msg of messages) {
        if (msg.id === lastDetection.toString()) {
            console.log("fetched lastDetection again")
        };
        content += msg.content.toLowerCase().replaceAll(" ", "").replaceAll("\n", "");
    }
    return lastDetection !== 0 ? content : content + message.content;
}

client.on("messageCreate", async message => {
    if (message.author.bot) return;
    if (message.channelId === "1564657268916617296") return;
    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, Record<string, number>>>;
    const guild = guilds[message.guildId!];
    if (!guild) return;
    if (!guild["enabled"]) return;
    if (!guild[message.author.id]) guild[message.author.id] = { lastDetection: 0, count: 0 };
    const CURSE_WORDS = (await axios.get("https://raw.githubusercontent.com/iPigTW/sorutobot/refs/heads/main/src/curse.json")).data["words"];
    let lastMessageContents = await fetchLastMessages(message);
    for (const [id, user] of message.mentions.users) {
        lastMessageContents.replace("<@" + id + ">", user.displayName);
    }
    for (const curse of CURSE_WORDS) {
        if (lastMessageContents.includes(curse)) {
            if (curse === "操" && lastMessageContents.length > 1) {
                const whitelist = ["場", "作"]
                if (whitelist.includes(lastMessageContents[lastMessageContents.indexOf(curse) + 1]) || lastMessageContents.indexOf(curse) > 0 && lastMessageContents[lastMessageContents.indexOf(curse) - 1] === "曹") {
                    continue;
                }
            }
            let count = guild[message.author.id]["count"] || 0;
            count += 1
            guild[message.author.id]["count"] = count;
            guild[message.author.id]["lastDetection"] = Number(message.id);
            await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
            await message.reply("你剛罵了 **" + curse + "** 目前講了 **" + count + "** 次髒話")
            break;
        }
    }
    console.log(lastMessageContents);
})

const commandData = []
for (const cmd of commands) {
    commandData.push(cmd[1].data);
}

const rest = new REST({ version: '10' }).setToken(TOKEN || "");
try {
    await rest.put(Routes.applicationCommands("1531233832664305664"), {
        body: commandData,
    });
    client.login(TOKEN);

} catch (err) {
    console.log(err)
}
