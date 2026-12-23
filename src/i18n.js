// Terjemahan sisi server: pesan error, notifikasi, dan email. Bahasa: id (default), en, ja.
const LANGS = ['id', 'en', 'ja'];
const T = [
  // key, id, en, ja
  ['e.project_id_required', 'project_id wajib', 'project_id is required', 'project_id は必須です'],
  ['e.no_changes', 'Tidak ada perubahan', 'No changes provided', '変更がありません'],
  ['e.issue_not_found', 'Issue tidak ditemukan', 'Issue not found', '課題が見つかりません'],
  ['e.status_invalid_issue', 'Status tidak valid untuk issue #{n}', 'Invalid status for issue #{n}', '課題 #{n} に対するステータスが無効です'],
  ['e.sprint_invalid_issue', 'Sprint tidak valid untuk issue #{n}', 'Invalid sprint for issue #{n}', '課題 #{n} に対するスプリントが無効です'],
  ['e.time_required', 'time_spent_min wajib', 'time_spent_min is required', 'time_spent_min は必須です'],
  ['e.target_invalid', 'target_id tidak valid', 'Invalid target issue', 'リンク先の課題が無効です'],
  ['e.status_invalid', 'status_id tidak valid', 'Invalid status', 'ステータスが無効です'],
  ['e.status_invalid_project', 'status_id tidak valid untuk project ini', 'Invalid status for this project', 'このプロジェクトでは無効なステータスです'],
  ['e.issue_required', 'project_id dan title wajib', 'project_id and title are required', 'project_id と title は必須です'],
  ['e.register_required', 'name, email, password (min 6) wajib diisi', 'Name, email and password (min. 6 characters) are required', '名前、メールアドレス、パスワード（6文字以上）は必須です'],
  ['e.project_key', 'name wajib & key harus 2-10 huruf/angka kapital', 'Name is required and the key must be 2–10 uppercase letters/digits', 'プロジェクト名は必須で、キーは英大文字・数字2〜10文字で入力してください'],
  ['e.ids_required', 'ids wajib diisi (maks 200)', 'ids are required (max 200)', 'ids は必須です（最大200件）'],
  ['e.file_required', 'file wajib', 'A file is required', 'ファイルを選択してください'],
  ['e.body_required', 'body wajib', 'Comment text is required', 'コメント内容は必須です'],
  ['e.assignee_member', 'Penanggung jawab harus anggota project', 'Assignee must be a project member', '担当者はプロジェクトのメンバーである必要があります'],
  ['e.password_min', 'Kata sandi minimal 6 karakter', 'Password must be at least 6 characters', 'パスワードは6文字以上で入力してください'],
  ['e.sprint_active', 'Sudah ada sprint aktif', 'There is already an active sprint', 'すでにアクティブなスプリントがあります'],
  ['e.status_in_use', 'Status masih dipakai oleh issue', 'This status is still used by issues', 'このステータスは課題で使用中です'],
  ['e.key_taken', 'Key project sudah dipakai', 'Project key is already taken', 'このプロジェクトキーは既に使用されています'],
  ['e.email_taken', 'Email sudah terdaftar', 'Email is already registered', 'このメールアドレスは既に登録されています'],
  ['e.user_not_found', 'User tidak ditemukan', 'User not found', 'ユーザーが見つかりません'],
  ['e.project_not_found', 'Project tidak ditemukan', 'Project not found', 'プロジェクトが見つかりません'],
  ['e.comment_not_found', 'Komentar tidak ditemukan', 'Comment not found', 'コメントが見つかりません'],
  ['e.comment_not_yours', 'Komentar tidak ditemukan / bukan milik Anda', 'Comment not found or not yours', 'コメントが見つからないか、あなたのコメントではありません'],
  ['e.file_not_found', 'File tidak ditemukan', 'File not found', 'ファイルが見つかりません'],
  ['e.admin_only', 'Hanya admin', 'Admins only', '管理者のみ実行できます'],
  ['e.forbidden', 'Akses ditolak', 'Access denied', 'アクセスが拒否されました'],
  ['e.token_missing', 'Token tidak ditemukan', 'Token not provided', 'トークンがありません'],
  ['e.token_invalid', 'Token tidak valid', 'Invalid token', 'トークンが無効です'],
  ['e.login_failed', 'Email atau password salah', 'Incorrect email or password', 'メールアドレスまたはパスワードが正しくありません'],
  ['e.self_edit', 'Tidak bisa mengubah akun Anda sendiri di sini', 'You can’t change your own account here', 'ここでは自分のアカウントは変更できません'],
  ['e.reset_invalid', 'Tautan tidak valid atau sudah kedaluwarsa', 'The link is invalid or has expired', 'リンクが無効か、有効期限が切れています'],
  ['e.current_pw_wrong', 'Kata sandi saat ini salah', 'Current password is incorrect', '現在のパスワードが正しくありません'],
  ['e.route_not_found', 'Route tidak ditemukan', 'Route not found', 'エンドポイントが見つかりません'],
  ['e.duplicate', 'Data duplikat', 'Duplicate data', '重複したデータです'],
  ['e.bad_reference', 'Referensi data tidak valid', 'Invalid data reference', 'データの参照が無効です'],
  ['e.server', 'Terjadi kesalahan server', 'Server error', 'サーバーエラーが発生しました'],
  ['e.rate_limit', 'Terlalu banyak percobaan, coba lagi beberapa menit lagi', 'Too many attempts, please try again in a few minutes', '試行回数が多すぎます。数分後にもう一度お試しください'],
  // notifikasi
  ['n.assigned', 'Anda ditugaskan ke {key}: {title}', 'You were assigned to {key}: {title}', '{key} があなたに割り当てられました: {title}'],
  ['n.updated', 'Issue #{n} diperbarui: {fields}', 'Issue #{n} was updated: {fields}', '課題 #{n} が更新されました: {fields}'],
  ['n.moved', '{actor} memindahkan issue #{n} ke "{status}"', '{actor} moved issue #{n} to "{status}"', '{actor} が課題 #{n} を「{status}」に移動しました'],
  ['n.commented', '{actor} berkomentar di issue #{n}', '{actor} commented on issue #{n}', '{actor} が課題 #{n} にコメントしました'],
  ['n.mentioned', '{actor} menyebut Anda di issue #{n}', '{actor} mentioned you in issue #{n}', '{actor} が課題 #{n} であなたをメンションしました'],
  ['n.due', 'Tenggat issue #{n} sudah dekat ({date})', 'Issue #{n} is due soon ({date})', '課題 #{n} の期限が近づいています（{date}）'],
  ['n.added', '{actor} menambahkan Anda ke project {project}', '{actor} added you to project {project}', '{actor} があなたをプロジェクト {project} に追加しました'],
  // email
  ['m.footer', 'Anda bisa mematikan email notifikasi di menu Profil.', 'You can turn off email notifications in the Profile menu.', 'メール通知はプロフィールメニューでオフにできます。'],
  ['m.open', 'Buka di Taskflow', 'Open in Taskflow', 'Taskflow で開く'],
  ['m.pw_changed_subject', 'Kata sandi Taskflow diubah', 'Your Taskflow password was changed', 'Taskflow のパスワードが変更されました'],
  ['m.pw_changed_title', 'Kata sandi diubah', 'Password changed', 'パスワードが変更されました'],
  ['m.pw_changed_body', 'Kata sandi akun Anda baru saja diubah. Jika ini bukan Anda, segera atur ulang kata sandi lewat halaman login.', 'Your account password was just changed. If this wasn’t you, reset your password from the login page right away.', 'アカウントのパスワードが変更されました。心当たりがない場合は、ログイン画面からすぐにパスワードを再設定してください。'],
  ['m.reset_subject', 'Atur ulang kata sandi Taskflow', 'Reset your Taskflow password', 'Taskflow のパスワード再設定'],
  ['m.reset_title', 'Atur ulang kata sandi', 'Reset your password', 'パスワードの再設定'],
  ['m.reset_body', 'Klik tombol di bawah untuk membuat kata sandi baru. Tautan berlaku 1 jam. Abaikan email ini jika Anda tidak memintanya.', 'Click the button below to create a new password. The link is valid for 1 hour. Ignore this email if you didn’t request it.', '下のボタンから新しいパスワードを設定してください。リンクの有効期限は1時間です。心当たりがない場合は、このメールを無視してください。'],
  ['m.reset_btn', 'Atur ulang kata sandi', 'Reset password', 'パスワードを再設定'],
  ['m.added_subject', 'Anda ditambahkan ke project {project}', 'You were added to project {project}', 'プロジェクト {project} に追加されました'],
  ['m.added_body', '{actor} menambahkan Anda ke project <b>{project}</b> sebagai {role}.', '{actor} added you to the project <b>{project}</b> as {role}.', '{actor} があなたをプロジェクト <b>{project}</b> に {role} として追加しました。'],
];
const M = { id: {}, en: {}, ja: {} };
for (const [k, id, en, ja] of T) { M.id[k] = id; M.en[k] = en; M.ja[k] = ja; }
// nama field untuk notifikasi "diperbarui: ..."
const F = {
  id: { title: 'judul', description: 'deskripsi', type: 'tipe', status_id: 'status', priority: 'prioritas', assignee_id: 'penanggung jawab', parent_id: 'epic', sprint_id: 'sprint', story_points: 'story points', original_estimate_min: 'estimasi', due_date: 'tenggat' },
  en: { title: 'title', description: 'description', type: 'type', status_id: 'status', priority: 'priority', assignee_id: 'assignee', parent_id: 'epic', sprint_id: 'sprint', story_points: 'story points', original_estimate_min: 'estimate', due_date: 'due date' },
  ja: { title: 'タイトル', description: '説明', type: 'タイプ', status_id: 'ステータス', priority: '優先度', assignee_id: '担当者', parent_id: 'エピック', sprint_id: 'スプリント', story_points: 'ストーリーポイント', original_estimate_min: '見積もり', due_date: '期限' },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Bahasa dari header Accept-Language (dikirim frontend); default id
function langOf(req) {
  for (const part of String(req.headers['accept-language'] || '').toLowerCase().split(',')) {
    const c = part.trim().slice(0, 2);
    if (LANGS.includes(c)) return c;
  }
  return 'id';
}

// tr(lang, key, params, html): kunci yang tidak dikenal dikembalikan apa adanya
function tr(lang, key, params = {}, html = false) {
  const tpl = (M[lang] && M[lang][key]) || M.id[key];
  if (!tpl) return key;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => {
    let v = params && params[k];
    if (v == null) return '';
    if (Array.isArray(v)) v = v.map((x) => (F[lang] || F.id)[x] || x).join(lang === 'ja' ? '、' : ', ');
    return html && k !== 'html' ? esc(v) : String(v);
  });
}
module.exports = { tr, langOf, LANGS };