exports.up = async (knex) => {
  await knex.schema.alterTable('projects', (t) => { t.enu('issue_visibility', ['all', 'assigned']).notNullable().defaultTo('all'); });
  // index untuk query yang paling sering: filter per project + status/bulan/penanggung jawab/sprint
  await knex.schema.alterTable('issues', (t) => {
    t.index(['project_id', 'resolved_at'], 'issues_project_resolved_idx');
    t.index(['project_id', 'created_at'], 'issues_project_created_idx');
    t.index(['project_id', 'assignee_id'], 'issues_project_assignee_idx');
    t.index(['project_id', 'sprint_id'], 'issues_project_sprint_idx');
    t.index(['reporter_id'], 'issues_reporter_idx');
  });
};
exports.down = async (knex) => {
  await knex.schema.alterTable('issues', (t) => {
    ['issues_project_resolved_idx', 'issues_project_created_idx', 'issues_project_assignee_idx', 'issues_project_sprint_idx', 'issues_reporter_idx'].forEach((n) => t.dropIndex([], n));
  });
  await knex.schema.alterTable('projects', (t) => { t.dropColumn('issue_visibility'); });
};