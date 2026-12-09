import { ChatInputCommandInteraction, EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import path from "path";
import fs from "fs/promises";
const DB_PATH = path.join(__dirname, "../db.json");

let data = new SlashCommandBuilder()
    .setName("count")
    .setDescription("查詢髒話次數")
    .addStringOption(option => option
        .setName("option")
        .setDescription("check 或 clear")
        .addChoices(
            { name: "check", value: "check" },
            { name: "clear", value: "clear" }
        )
        .setRequired(true));
async function execute(interaction: ChatInputCommandInteraction) {
    const option = interaction.options.getString("option")
    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, Record<string, string | number>>>;
    if (option === "check") {
        let message = new EmbedBuilder().setTitle("髒話次數")
        let description = " ";
        for (const [user, data] of Object.entries(guilds[interaction.guildId!])) {
            if (user === "enabled") continue;
            description += "<@" + user + ">: " + data["count"] + "\n";
        }
        message.setDescription(description);
        await interaction.reply({ embeds: [message] })
    } else if (option === "clear") {
        if (interaction.member?.user.id != "1113319860760494161") {
            await interaction.reply("https://giphy.com/embed/9x07BxFuLA8jrRB4I8");
            return;
        }
        await interaction.reply("清除完畢")
        for (const [user, data] of Object.entries(guilds[interaction.guildId!])) {
            if (user === "enabled" || typeof data === "number") continue;
            guilds[interaction.guildId!][user]["count"] = 0;
            guilds[interaction.guildId!][user]["lastDetection"] = Number(interaction.channel?.lastMessageId);
            await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
        }
    }
}
export default { data, execute }