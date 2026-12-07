import {
    ChannelType,
    MessageFlags,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("todo")
    .setDescription("Todo List commands")
    .addSubcommand((subcommand) =>
        subcommand
            .setName("add")
            .setDescription("Add an item to your todo list.")
            .addStringOption((option) =>
                option.setName("item").setDescription("Set the item for the session").setRequired(true),
            )
            .addStringOption((option) =>
                option
                    .setName("description")
                    .setDescription("Set the description for the item")
            )
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("list")
            .setDescription("View your todo list")
            .addUserOption((option) =>
                option
                    .setName("user")
                    .setDescription("View the todo list of someone from your room"))
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("done")
            .setDescription("Check off an item from your todo list.")
            .addIntegerOption((option) => 
                option.setName("number").setDescription("The number of the item to check off").setMinValue(1).setRequired(true)
            )
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("delete")
            .setDescription("Delete todo items.")
            .addIntegerOption((option) =>
                option
                    .setName("number")
                    .setDescription("Delete a todo by its number")
                    .setMinValue(1),
            )
            .addBooleanOption((option) =>
                option
                    .setName("checked")
                    .setDescription("Delete all checked-off todos"),
            )
            .addBooleanOption((option) =>
                option
                    .setName("all")
                    .setDescription("Delete all of your todos"),
            )
    );

/** @type {import('../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
    const todos = interaction.client.userTodos;
    const focusSessions = interaction.client.focusSessions;
    const pomoSessions = interaction.client.pomoSessions;
    const subcommand = interaction.options.getSubcommand();

    if(subcommand === 'add'){
        const item = interaction.options.getString("item");
        const description = interaction.options.getString("description")

        let userList = todos.get(interaction.user.id);

        if(!userList){
            userList = [];
            todos.set(interaction.user.id, userList);
        }

        if(userList.length >= 15){
            return interaction.reply({
                content: `You already have a lot of todos! Check some off with \`/todo done {number}\``,
                flags: MessageFlags.Ephemeral,
            });
        }

        userList.push({item, description, done: false});
        return interaction.reply({
            content: `#${userList.length} : ${item} ${description ? `- ${description}`: ``}`
        })
    }

    if (subcommand === 'list') {
        const targetUser = interaction.options.getUser("user") ?? interaction.user;

        if (targetUser.id !== interaction.user.id) {
            const callerChannelId = interaction.member?.voice?.channelId;
            const isActiveRoom =
                focusSessions.has(callerChannelId) || pomoSessions.has(callerChannelId);
            const targetIsInRoom =
                interaction.member?.voice?.channel?.members.has(targetUser.id);

            if (!callerChannelId || !isActiveRoom || !targetIsInRoom) {
                return interaction.reply({
                    content: "You can only view another user's todo list while you are both in the same active Focus or Pomodoro room.",
                    flags: MessageFlags.Ephemeral,
                });
            }
        }

        const list = todos.get(targetUser.id);
        if (!list || list.length === 0) {
            return interaction.reply(
                targetUser.id === interaction.user.id
                    ? "You don't have any todos yet."
                    : `${targetUser.username} doesn't have any todos yet.`,
            );
        }

        const lines = list.map((task, index) => {
            const status = task.done ? "✅" : "⬜";
            const description = task.description ? ` - ${task.description}` : "";
            return `${index + 1}. ${status} ${task.item}${description}`;
        });

        return interaction.reply(
            `**${targetUser.id === interaction.user.id ? "Your" : `${targetUser.username}'s`} todo list**\n${lines.join("\n")}`,
        );
    }

    if (subcommand === 'done') {
        const num = interaction.options.getInteger("number");
        const list = todos.get(interaction.user.id);

        if (num === null || !list || num > list.length) {
            return interaction.reply({
                content: `Todo #${num} doesn't exist.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        const task = list[num - 1];
        if (task.done) {
            return interaction.reply({
                content: `Todo #${num} is already checked off.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        task.done = true;
        return interaction.reply(`Checked off todo #${num}: ${task.item}`);
    }

    if (subcommand === 'delete') {
        const num = interaction.options.getInteger("number");
        const clearChecked = interaction.options.getBoolean("checked") ?? false;
        const clearAll = interaction.options.getBoolean("all") ?? false;

        if (num === null && !clearChecked && !clearAll) {
            return interaction.reply({
                content: "Specify a task number, `checked: True`, or `all: True`.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const selectedOptions = [num !== null, clearChecked, clearAll].filter(Boolean).length;
        if (selectedOptions > 1) {
            return interaction.reply({
                content: "Choose only one deletion option at a time.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const list = todos.get(interaction.user.id);
        if (!list || list.length === 0) {
            return interaction.reply({
                content: "You don't have any todos to delete.",
                flags: MessageFlags.Ephemeral,
            });
        }

        if (clearAll) {
            todos.delete(interaction.user.id);
            return interaction.reply(`Deleted all ${list.length} todo(s).`);
        } else if (clearChecked) {
            const remaining = list.filter((task) => !task.done);
            const removedCount = list.length - remaining.length;

            if (removedCount === 0) {
                return interaction.reply({
                    content: "You don't have any checked-off todos to delete.",
                    flags: MessageFlags.Ephemeral,
                });
            }

            if (remaining.length === 0) {
                todos.delete(interaction.user.id);
            } else {
                todos.set(interaction.user.id, remaining);
            }

            return interaction.reply(`Deleted ${removedCount} checked-off todo(s).`);
        } else if (num !== null) {
            if (num > list.length) {
                return interaction.reply({
                    content: `Todo #${num} doesn't exist.`,
                    flags: MessageFlags.Ephemeral,
                });
            }

            const [removedTask] = list.splice(num - 1, 1);
            if (list.length === 0) {
                todos.delete(interaction.user.id);
            }

            return interaction.reply(
                `Deleted #${num}: ${removedTask.item}. Remaining todos have been renumbered.`,
            );
        }
    }
}