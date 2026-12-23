exports.up = async (knex) => {
  await knex.schema.alterTable('users', (t) => { t.boolean('email_notifications').notNullable().defaultTo(true); });
  await knex.schema.alterTable('issues', (t) => { t.timestamp('due_reminded_at').nullable(); });
  await knex.schema.createTable('password_resets', (t) => {
    t.increments('id');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('token_hash', 64).notNullable().unique();
    t.dateTime('expires_at').notNullable();
    t.dateTime('used_at').nullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('password_resets');
  await knex.schema.alterTable('issues', (t) => { t.dropColumn('due_reminded_at'); });
  await knex.schema.alterTable('users', (t) => { t.dropColumn('email_notifications'); });
};
