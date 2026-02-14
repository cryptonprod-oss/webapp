import { Scenes } from 'telegraf';

export const tariffWizard = new Scenes.WizardScene(
  'tariff-wizard',
  async (ctx) => { await ctx.reply('Название тарифа?'); return ctx.wizard.next(); },
  async (ctx) => { ctx.wizard.state.title = 'text' in ctx.message! ? ctx.message.text : ''; await ctx.reply('Короткое описание?'); return ctx.wizard.next(); },
  async (ctx) => { ctx.wizard.state.shortDesc = 'text' in ctx.message! ? ctx.message.text : ''; await ctx.reply('Длинное описание (HTML)?'); return ctx.wizard.next(); },
  async (ctx) => { ctx.wizard.state.longDesc = 'text' in ctx.message! ? ctx.message.text : ''; await ctx.reply('Цена в копейках?'); return ctx.wizard.next(); },
  async (ctx) => { await ctx.reply('Для демо используйте backend /api/admin/tariffs для полного создания с фото и каналами.'); return ctx.scene.leave(); },
);
