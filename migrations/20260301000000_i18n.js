exports.up = async (knex) => {
  await knex.schema.alterTable('users', (t) => { t.string('lang', 2).notNullable().defaultTo('id'); });
  await knex.schema.alterTable('notifications', (t) => { t.string('msg_key', 40).nullable(); t.text('msg_params').nullable(); });
};
exports.down = async (knex) => {
  await knex.schema.alterTable('notifications', (t) => { t.dropColumn('msg_key'); t.dropColumn('msg_params'); });
  await knex.schema.alterTable('users', (t) => { t.dropColumn('lang'); });
};