exports.up = async (knex) => {
  await knex.schema.createTable('users', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.string('email').notNullable().unique();
    t.string('password').notNullable();
    t.string('avatar_url');
    t.enu('role', ['admin', 'user']).notNullable().defaultTo('user');
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('projects', (t) => {
    t.increments('id');
    t.string('key', 10).notNullable().unique();
    t.string('name').notNullable();
    t.text('description');
    t.integer('lead_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.integer('issue_counter').unsigned().notNullable().defaultTo(0);
    t.boolean('archived').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('project_members', (t) => {
    t.increments('id');
    t.integer('project_id').unsigned().notNullable().references('id').inTable('projects').onDelete('CASCADE');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.enu('role', ['admin', 'member', 'viewer']).notNullable().defaultTo('member');
    t.unique(['project_id', 'user_id']);
  });

  // Workflow per project (kolom board)
  await knex.schema.createTable('statuses', (t) => {
    t.increments('id');
    t.integer('project_id').unsigned().notNullable().references('id').inTable('projects').onDelete('CASCADE');
    t.string('name').notNullable();
    t.enu('category', ['todo', 'in_progress', 'done']).notNullable().defaultTo('todo');
    t.integer('position').notNullable().defaultTo(0);
    t.unique(['project_id', 'name']);
  });

  await knex.schema.createTable('sprints', (t) => {
    t.increments('id');
    t.integer('project_id').unsigned().notNullable().references('id').inTable('projects').onDelete('CASCADE');
    t.string('name').notNullable();
    t.text('goal');
    t.enu('state', ['planned', 'active', 'closed']).notNullable().defaultTo('planned');
    t.date('start_date');
    t.date('end_date');
    t.timestamp('completed_at').nullable();
    t.timestamps(true, true);
  });

  await knex.schema.createTable('issues', (t) => {
    t.increments('id');
    t.integer('project_id').unsigned().notNullable().references('id').inTable('projects').onDelete('CASCADE');
    t.integer('number').unsigned().notNullable();
    t.enu('type', ['epic', 'story', 'task', 'bug', 'subtask']).notNullable().defaultTo('task');
    t.string('title', 500).notNullable();
    t.text('description', 'longtext');
    t.integer('status_id').unsigned().notNullable().references('id').inTable('statuses');
    t.enu('priority', ['lowest', 'low', 'medium', 'high', 'highest']).notNullable().defaultTo('medium');
    t.integer('reporter_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.integer('assignee_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.integer('parent_id').unsigned().references('id').inTable('issues').onDelete('SET NULL'); // epic / parent task
    t.integer('sprint_id').unsigned().references('id').inTable('sprints').onDelete('SET NULL');
    t.decimal('story_points', 5, 1);
    t.integer('original_estimate_min').unsigned();
    t.date('due_date');
    t.integer('position').notNullable().defaultTo(0);
    t.timestamp('resolved_at').nullable();
    t.timestamps(true, true);
    t.unique(['project_id', 'number']);
    t.index(['project_id', 'status_id']);
    t.index(['assignee_id']);
    t.index(['sprint_id']);
  });

  await knex.schema.createTable('labels', (t) => {
    t.increments('id');
    t.integer('project_id').unsigned().notNullable().references('id').inTable('projects').onDelete('CASCADE');
    t.string('name', 50).notNullable();
    t.string('color', 7).defaultTo('#6b7280');
    t.unique(['project_id', 'name']);
  });

  await knex.schema.createTable('issue_labels', (t) => {
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('label_id').unsigned().notNullable().references('id').inTable('labels').onDelete('CASCADE');
    t.primary(['issue_id', 'label_id']);
  });

  await knex.schema.createTable('comments', (t) => {
    t.increments('id');
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.text('body').notNullable();
    t.timestamps(true, true);
  });

  await knex.schema.createTable('attachments', (t) => {
    t.increments('id');
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.string('filename').notNullable();
    t.string('original_name').notNullable();
    t.string('mime_type');
    t.integer('size').unsigned();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('worklogs', (t) => {
    t.increments('id');
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.integer('time_spent_min').unsigned().notNullable();
    t.text('description');
    t.date('started_at').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('issue_watchers', (t) => {
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.primary(['issue_id', 'user_id']);
  });

  await knex.schema.createTable('issue_links', (t) => {
    t.increments('id');
    t.integer('source_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('target_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.enu('type', ['blocks', 'relates', 'duplicates']).notNullable().defaultTo('relates');
    t.unique(['source_id', 'target_id', 'type']);
  });

  await knex.schema.createTable('activity_logs', (t) => {
    t.increments('id');
    t.integer('issue_id').unsigned().notNullable().references('id').inTable('issues').onDelete('CASCADE');
    t.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    t.string('field').notNullable();
    t.text('old_value');
    t.text('new_value');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.index(['issue_id']);
  });

  await knex.schema.createTable('notifications', (t) => {
    t.increments('id');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.integer('issue_id').unsigned().references('id').inTable('issues').onDelete('CASCADE');
    t.string('message', 500).notNullable();
    t.boolean('is_read').notNullable().defaultTo(false);
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.index(['user_id', 'is_read']);
  });
};

exports.down = async (knex) => {
  for (const t of ['notifications', 'activity_logs', 'issue_links', 'issue_watchers', 'worklogs',
    'attachments', 'comments', 'issue_labels', 'labels', 'issues', 'sprints', 'statuses',
    'project_members', 'projects', 'users']) {
    await knex.schema.dropTableIfExists(t);
  }
};
