/* lang.js - i18n Taskflow (frontend): Indonesia (sumber), English, 日本語.
 * Teks di kode memakai bahasa Indonesia sebagai kunci. Teks yang muncul di layar diterjemahkan otomatis
 * (MutationObserver). Teks baru yang belum ada di kamus tampil dalam bahasa Indonesia.
 * Konten pengguna (judul issue, komentar, nama) ada di elemen .t / #cb… dan tidak pernah diterjemahkan. */
(function () {
  const LS = ['id', 'en', 'ja'];
  let L = localStorage.lang;
  if (!LS.includes(L)) { const b = (navigator.language || 'id').slice(0, 2); L = LS.includes(b) ? b : 'id'; }
  window.LANG = L; document.documentElement.lang = L;

  // [indonesia, english, 日本語]
  const R = [
    // --- login & akun
    ['Masuk', 'Sign in', 'ログイン'], ['Daftar', 'Sign up', '新規登録'], ['Buat akun baru', 'Create a new account', '新しいアカウントを作成'],
    ['Masuk untuk mengelola pekerjaan tim Anda', 'Sign in to manage your team’s work', 'ログインしてチームの作業を管理'],
    ['Nama', 'Name', '名前'], ['Email', 'Email', 'メールアドレス'], ['Kata sandi', 'Password', 'パスワード'],
    ['Lupa kata sandi?', 'Forgot your password?', 'パスワードをお忘れですか？'], ['Lupa kata sandi', 'Forgot password', 'パスワードを忘れた場合'],
    ['Belum punya akun?', 'Don’t have an account?', 'アカウントをお持ちでない場合'], ['Sudah punya akun?', 'Already have an account?', 'すでにアカウントをお持ちの場合'],
    ['Masukkan email Anda. Kami akan mengirim tautan untuk membuat kata sandi baru.', 'Enter your email. We’ll send you a link to create a new password.', 'メールアドレスを入力してください。新しいパスワードを設定するためのリンクを送信します。'],
    ['Kirim tautan', 'Send link', 'リンクを送信'], ['Kembali ke halaman masuk', 'Back to sign in', 'ログイン画面に戻る'],
    ['Kata sandi baru', 'New password', '新しいパスワード'], ['Buat kata sandi baru untuk akun Anda.', 'Create a new password for your account.', 'アカウントの新しいパスワードを設定してください。'],
    ['Simpan kata sandi', 'Save password', 'パスワードを保存'],
    ['Memuat…', 'Loading…', '読み込み中…'], ['Gagal memuat.', 'Failed to load.', '読み込みに失敗しました。'], ['Coba lagi', 'Try again', '再試行'],
    // --- navigasi
    ['Untuk saya', 'For me', 'マイ・ダッシュボード'], ['Project', 'Projects', 'プロジェクト'], ['Project baru', 'New project', '新規プロジェクト'],
    ['Board', 'Board', 'ボード'], ['Backlog', 'Backlog', 'バックログ'], ['Laporan', 'Reports', 'レポート'], ['Tim', 'Team', 'チーム'], ['Pengaturan', 'Settings', '設定'],
    ['Buat issue', 'Create issue', '課題を作成'], ['Notifikasi', 'Notifications', '通知'],
    ['Cari issue di board atau backlog…', 'Search issues on the board or backlog…', 'ボードまたはバックログの課題を検索…'],
    ['Profil & kata sandi', 'Profile & password', 'プロフィールとパスワード'],
    // --- dashboard
    ['Ringkasan pekerjaan Anda.', 'Your work at a glance.', 'あなたの作業の概要です。'],
    ['Belum ada project. Buat lewat tombol + di sidebar, atau minta admin project menambahkan Anda lewat menu Tim.', 'No projects yet. Create one with the + button in the sidebar, or ask a project admin to add you from the Team menu.', 'プロジェクトがありません。サイドバーの + ボタンで作成するか、プロジェクト管理者に「チーム」メニューから追加してもらってください。'],
    ['Ditugaskan ke saya', 'Assigned to me', '自分に割り当て'], ['Tidak ada issue yang perlu Anda kerjakan.', 'Nothing for you to work on.', '対応が必要な課題はありません。'],
    ['Baru diperbarui', 'Recently updated', '最近の更新'], ['Belum ada aktivitas.', 'No activity yet.', 'アクティビティはまだありません。'],
    // --- board & backlog
    ['Semua / sprint aktif', 'All / active sprint', 'すべて / アクティブなスプリント'], ['Semua issue (belum ada sprint aktif)', 'All issues (no active sprint)', 'すべての課題（アクティブなスプリントなし）'],
    ['Tarik issue ke sini', 'Drag issues here', 'ここに課題をドラッグ'],
    ['Rencanakan sprint, filter, dan edit banyak issue sekaligus.', 'Plan sprints, filter, and edit many issues at once.', 'スプリントの計画、フィルター、複数課題の一括編集ができます。'],
    ['Pilih semua', 'Select all', 'すべて選択'], ['Semua status', 'All statuses', 'すべてのステータス'], ['Semua penanggung jawab', 'All assignees', 'すべての担当者'],
    ['Semua tipe', 'All types', 'すべてのタイプ'], ['Semua prioritas', 'All priorities', 'すべての優先度'], ['Saya', 'Me', '自分'], ['Belum ditugaskan', 'Unassigned', '未割り当て'],
    ['Ekspor CSV', 'Export CSV', 'CSV エクスポート'], ['Buat sprint', 'Create sprint', 'スプリントを作成'], ['Mulai sprint', 'Start sprint', 'スプリントを開始'],
    ['Selesaikan sprint', 'Complete sprint', 'スプリントを完了'], ['Tidak ada issue.', 'No issues.', '課題はありません。'],
    ['Ubah status…', 'Change status…', 'ステータスを変更…'], ['Penanggung jawab…', 'Assignee…', '担当者…'], ['Pindah ke sprint…', 'Move to sprint…', 'スプリントへ移動…'], ['Prioritas…', 'Priority…', '優先度…'],
    // --- umum
    ['Hapus', 'Delete', '削除'], ['Batal', 'Cancel', 'キャンセル'], ['Simpan', 'Save', '保存'], ['Tutup', 'Close', '閉じる'], ['Tambah', 'Add', '追加'],
    ['Buat', 'Create', '作成'], ['Catat', 'Log', '記録'], ['edit', 'edit', '編集'], ['hapus', 'delete', '削除'], ['Unduh', 'Download', 'ダウンロード'],
    // --- laporan
    ['Per status', 'By status', 'ステータス別'], ['Per penanggung jawab', 'By assignee', '担当者別'], ['Per tipe', 'By type', 'タイプ別'],
    ['Velocity (poin selesai per sprint)', 'Velocity (points completed per sprint)', 'ベロシティ（スプリントごとの完了ポイント）'],
    ['Selesaikan sprint pertama untuk melihat velocity.', 'Complete your first sprint to see velocity.', '最初のスプリントを完了するとベロシティが表示されます。'], ['Belum ada data', 'No data yet', 'データがありません'],
    // --- project & sprint
    ['Key (2–10 huruf kapital, mis. WEB)', 'Key (2–10 uppercase letters, e.g. WEB)', 'キー（英大文字2〜10文字、例: WEB）'], ['Deskripsi', 'Description', '説明'], ['Buat project', 'Create project', 'プロジェクトを作成'],
    ['Sprint baru', 'New sprint', '新規スプリント'], ['Tujuan sprint', 'Sprint goal', 'スプリントの目標'], ['Tanggal mulai', 'Start date', '開始日'], ['Tanggal berakhir', 'End date', '終了日'],
    // --- issue
    ['Buat subtask', 'Create subtask', 'サブタスクを作成'], ['Tipe', 'Type', 'タイプ'], ['Prioritas', 'Priority', '優先度'], ['Judul', 'Title', 'タイトル'],
    ['Penanggung jawab', 'Assignee', '担当者'], ['Sprint', 'Sprint', 'スプリント'], ['Story points', 'Story points', 'ストーリーポイント'], ['Tenggat', 'Due date', '期限'],
    ['Status', 'Status', 'ステータス'], ['Epic', 'Epic', 'エピック'], ['Tanpa epic', 'No epic', 'エピックなし'], ['Label', 'Labels', 'ラベル'],
    ['Belum ada label. Admin bisa menambahkannya di Pengaturan.', 'No labels yet. Admins can add them in Settings.', 'ラベルはまだありません。管理者が「設定」から追加できます。'], ['Belum ada label.', 'No labels yet.', 'ラベルはまだありません。'],
    ['Tambahkan deskripsi…', 'Add a description…', '説明を追加…'], ['Subtask', 'Subtasks', 'サブタスク'], ['+ Subtask', '+ Subtask', '+ サブタスク'], ['+ Issue', '+ Issue', '+ 課題'],
    ['Tautan issue', 'Linked issues', 'リンクされた課題'], ['Tautkan', 'Link', 'リンク'], ['memblokir', 'blocks', 'ブロックする'], ['diblokir oleh', 'is blocked by', 'ブロックされている'],
    ['terkait dengan', 'relates to', '関連'], ['duplikat dari', 'duplicates', '重複'], ['diduplikasi oleh', 'is duplicated by', '重複されている'], ['Lampiran', 'Attachments', '添付ファイル'],
    ['Ikuti', 'Watch', 'ウォッチ'], ['Berhenti mengikuti', 'Unwatch', 'ウォッチ解除'], ['Duplikat', 'Clone', '複製'],
    ['Riwayat', 'History', '履歴'], ['Waktu kerja', 'Work log', '作業ログ'], ['Belum ada perubahan.', 'No changes yet.', '変更履歴はありません。'], ['Menit', 'Minutes', '分'],
    ['Apa yang dikerjakan?', 'What did you work on?', '作業内容'], ['Total waktu tercatat:', 'Total time logged:', '記録された合計時間:'],
    ['Tulis komentar… gunakan @email untuk menyebut anggota', 'Write a comment… use @email to mention a member', 'コメントを入力… @メールアドレス でメンバーをメンション'],
    ['Kirim komentar', 'Post comment', 'コメントを投稿'], ['Sebut anggota…', 'Mention a member…', 'メンバーをメンション…'],
    // --- tipe, prioritas, role, nama field riwayat
    ['story', 'story', 'ストーリー'], ['task', 'task', 'タスク'], ['bug', 'bug', 'バグ'], ['epic', 'epic', 'エピック'], ['subtask', 'subtask', 'サブタスク'],
    ['highest', 'highest', '最高'], ['high', 'high', '高'], ['medium', 'medium', '中'], ['low', 'low', '低'], ['lowest', 'lowest', '最低'],
    ['member', 'member', 'メンバー'], ['admin', 'admin', '管理者'], ['viewer', 'viewer', '閲覧者'], ['user', 'user', 'ユーザー'],
    ['status', 'status', 'ステータス'], ['penanggung jawab', 'assignee', '担当者'], ['sprint', 'sprint', 'スプリント'], ['story points', 'story points', 'ストーリーポイント'],
    ['tenggat', 'due date', '期限'], ['estimasi (menit)', 'estimate (min)', '見積もり（分）'], ['parent', 'parent', '親'], ['judul', 'title', 'タイトル'],
    ['deskripsi', 'description', '説明'], ['tipe', 'type', 'タイプ'], ['prioritas', 'priority', '優先度'], ['kosong', 'empty', '空'],
    // --- tim, pengaturan, profil, notifikasi, pengguna
    ['Hanya admin project yang bisa mengelola anggota.', 'Only project admins can manage members.', 'メンバーを管理できるのはプロジェクト管理者のみです。'], ['Pilih pengguna', 'Select a user', 'ユーザーを選択'],
    ['Pengaturan project', 'Project settings', 'プロジェクト設定'], ['Status workflow (kolom board)', 'Workflow statuses (board columns)', 'ワークフローのステータス（ボードの列）'],
    ['To do', 'To do', '未着手'], ['In progress', 'In progress', '進行中'], ['Selesai', 'Done', '完了'], ['Tambah status', 'Add status', 'ステータスを追加'], ['Tambah label', 'Add label', 'ラベルを追加'],
    ['Nama status baru', 'New status name', '新しいステータス名'], ['Nama label', 'Label name', 'ラベル名'], ['Zona berbahaya', 'Danger zone', '危険な操作'],
    ['Arsipkan project', 'Archive project', 'プロジェクトをアーカイブ'], ['Hapus project', 'Delete project', 'プロジェクトを削除'],
    ['Profil', 'Profile', 'プロフィール'], ['Kirim notifikasi lewat email', 'Send notifications by email', 'メールで通知を受け取る'], ['Simpan profil', 'Save profile', 'プロフィールを保存'],
    ['Ganti kata sandi', 'Change password', 'パスワードを変更'], ['Kata sandi saat ini', 'Current password', '現在のパスワード'], ['Ulangi kata sandi baru', 'Repeat new password', '新しいパスワード（確認）'],
    ['Kelola pengguna', 'Manage users', 'ユーザー管理'], ['Keluar dari akun', 'Sign out', 'ログアウト'],
    ['Tandai semua dibaca', 'Mark all as read', 'すべて既読にする'],
    ['Belum ada notifikasi. Notifikasi muncul saat Anda ditugaskan, disebut, atau issue Anda berubah.', 'No notifications yet. You’ll get one when you’re assigned, mentioned, or when your issues change.', '通知はまだありません。割り当て、メンション、課題の変更時に通知されます。'],
    ['Nonaktifkan akun agar tidak bisa login lagi.', 'Deactivate an account to block it from signing in.', 'アカウントを無効にすると、ログインできなくなります。'], ['Anda', 'You', 'あなた'], ['Nonaktifkan', 'Deactivate', '無効にする'], ['Aktifkan', 'Activate', '有効にする'],
    // --- toast
    ['Anggota dikeluarkan', 'Member removed', 'メンバーを削除しました'], ['File diunggah', 'File uploaded', 'ファイルをアップロードしました'], ['Issue dibuat', 'Issue created', '課題を作成しました'],
    ['Jika email terdaftar, tautan reset sudah dikirim', 'If the email is registered, a reset link has been sent', 'メールアドレスが登録されている場合、再設定リンクを送信しました'],
    ['Kata sandi baru tidak sama', 'The new passwords don’t match', '新しいパスワードが一致しません'], ['Kata sandi berhasil diganti', 'Password changed successfully', 'パスワードを変更しました'],
    ['Kata sandi diperbarui, silakan masuk', 'Password updated, please sign in', 'パスワードを更新しました。ログインしてください'], ['Komentar diperbarui', 'Comment updated', 'コメントを更新しました'],
    ['Komentar tidak boleh kosong', 'Comment can’t be empty', 'コメントを入力してください'], ['Pengaturan disimpan', 'Settings saved', '設定を保存しました'], ['Pengguna diperbarui', 'User updated', 'ユーザーを更新しました'],
    ['Perubahan disimpan', 'Changes saved', '変更を保存しました'], ['Profil disimpan', 'Profile saved', 'プロフィールを保存しました'], ['Role diperbarui', 'Role updated', 'ロールを更新しました'],
    ['Tautan ditambahkan', 'Link added', 'リンクを追加しました'], ['Sprint dimulai', 'Sprint started', 'スプリントを開始しました'],
    ['Sprint selesai, issue yang belum selesai kembali ke backlog', 'Sprint completed, unfinished issues moved back to the backlog', 'スプリントを完了しました。未完了の課題はバックログに戻りました'],
    ['Gagal mengekspor', 'Export failed', 'エクスポートに失敗しました'], ['Gagal mengunduh file', 'Download failed', 'ダウンロードに失敗しました'],
    ['Gagal mengunggah (maks 10 MB)', 'Upload failed (max 10 MB)', 'アップロードに失敗しました（最大10MB）'], ['Terjadi kesalahan', 'Something went wrong', 'エラーが発生しました'],
    // --- konfirmasi
    ['Arsipkan project ini? Project akan hilang dari daftar.', 'Archive this project? It will disappear from the list.', 'このプロジェクトをアーカイブしますか？一覧から表示されなくなります。'],
    ['Hapus issue ini secara permanen?', 'Permanently delete this issue?', 'この課題を完全に削除しますか？'], ['Hapus komentar ini?', 'Delete this comment?', 'このコメントを削除しますか？'],
    ['Hapus lampiran ini?', 'Delete this attachment?', 'この添付ファイルを削除しますか？'], ['Hapus project beserta SEMUA issue di dalamnya secara permanen?', 'Permanently delete the project and ALL its issues?', 'プロジェクトと含まれるすべての課題を完全に削除しますか？'],
    ['Hapus status ini?', 'Delete this status?', 'このステータスを削除しますか？'],
    ['Keluarkan anggota ini dari project? Issue yang ditugaskan kepadanya akan dilepas.', 'Remove this member from the project? Issues assigned to them will be unassigned.', 'このメンバーをプロジェクトから削除しますか？割り当てられた課題は未割り当てになります。'],
    // --- v4: filter, laporan bulanan, visibilitas
    ['Belum selesai', 'Open', '未完了'], ['Semua', 'All', 'すべて'], ['Dibuat di bulan', 'Created in', '作成月'], ['Selesai di bulan', 'Resolved in', '完了月'],
    ['Muat lebih banyak', 'Load more', 'さらに読み込む'], ['Persempit filter untuk melihat sisanya.', 'Narrow the filters to see the rest.', 'フィルターを絞り込んで残りを表示してください。'],
    ['Per bulan (12 bulan terakhir)', 'By month (last 12 months)', '月別（直近12か月）'], ['Dibuat', 'Created', '作成'], ['Rincian per penanggung jawab', 'Breakdown by assignee', '担当者別の内訳'],
    ['Lihat issue yang selesai di bulan ini', 'View issues resolved in this month', 'この月に完了した課題を表示'], ['Lihat issue yang dibuat di bulan ini', 'View issues created in this month', 'この月に作成した課題を表示'],
    ['Visibilitas issue', 'Issue visibility', '課題の表示範囲'], ['Semua anggota melihat semua issue', 'All members see all issues', 'すべてのメンバーがすべての課題を表示'],
    ['Anggota hanya melihat issue yang ditugaskan, dibuat, atau diikutinya', 'Members only see issues assigned to, created by, or watched by them', 'メンバーは自分に割り当てられた・自分が作成した・ウォッチしている課題のみ表示'],
    ['Admin project selalu melihat semua issue.', 'Project admins always see all issues.', 'プロジェクト管理者は常にすべての課題を表示できます。'],
  ];
  const D = { en: {}, ja: {} };
  for (const [i, e, j] of R) { D.en[i] = e; D.ja[i] = j; }
  const T = (s) => { const d = D[window.LANG]; return d && d[s] !== undefined ? d[s] : s; };
  const s1 = (n, w) => (n == 1 ? w : w + 's');
  // Teks dinamis: [regex, en(m,T), ja(m,T)]
  const P = [
    [/^(\d+) dipilih$/, (m) => `${m[1]} selected`, (m) => `${m[1]}件選択中`],
    [/^(\d+) issue$/, (m) => `${m[1]} ${s1(m[1], 'issue')}`, (m) => `${m[1]}件`],
    [/^(\d+) issue aktif$/, (m) => `${m[1]} active ${s1(m[1], 'issue')}`, (m) => `進行中 ${m[1]}件`],
    [/^(\d+) issue · (aktif|direncanakan|ditutup)$/, (m) => `${m[1]} ${s1(m[1], 'issue')} · ${{ aktif: 'active', direncanakan: 'planned', ditutup: 'closed' }[m[2]]}`, (m) => `${m[1]}件 · ${{ aktif: 'アクティブ', direncanakan: '計画中', ditutup: '終了' }[m[2]]}`],
    [/^Menampilkan (\d+) dari (\d+) issue$/, (m) => `Showing ${m[1]} of ${m[2]} ${s1(m[2], 'issue')}`, (m) => `${m[2]}件中${m[1]}件を表示`],
    [/^Masih terbuka: (\d+)$/, (m) => `Still open: ${m[1]}`, (m) => `未完了: ${m[1]}件`],
    [/^Kolom selesai hanya menampilkan issue yang selesai (\d+) hari terakhir\. Lihat semuanya di Backlog dengan filter Selesai\.$/, (m) => `The Done column only shows issues resolved in the last ${m[1]} days. See all of them in the Backlog with the Done filter.`, (m) => `完了列には直近${m[1]}日以内に完了した課題のみ表示されます。すべてバックログの「完了」フィルターで確認できます。`],
    [/^Halo, (.+)$/, (m) => `Hello, ${m[1]}`, (m) => `こんにちは、${m[1]}さん`],
    [/^Komentar \((\d+)\)$/, (m) => `Comments (${m[1]})`, (m) => `コメント (${m[1]})`],
    [/^Tim (.+)$/, (m) => `Team ${m[1]}`, (m) => `${m[1]} のチーム`],
    [/^Ringkasan pekerjaan di (.+)\.$/, (m) => `Work summary for ${m[1]}.`, (m) => `${m[1]} の作業サマリー。`],
    [/^([\d.]+) poin$/, (m) => `${m[1]} points`, (m) => `${m[1]} ポイント`],
    [/^Issue diduplikat: (.+)$/, (m) => `Issue cloned: ${m[1]}`, (m) => `課題を複製しました: ${m[1]}`],
    [/^(\d+) issue dihapus$/, (m) => `${m[1]} ${s1(m[1], 'issue')} deleted`, (m) => `${m[1]}件の課題を削除しました`],
    [/^(\d+) issue diperbarui$/, (m) => `${m[1]} ${s1(m[1], 'issue')} updated`, (m) => `${m[1]}件の課題を更新しました`],
    [/^Hapus (\d+) issue secara permanen\? \(khusus admin project\)$/, (m) => `Permanently delete ${m[1]} ${s1(m[1], 'issue')}? (project admins only)`, (m) => `${m[1]}件の課題を完全に削除しますか？（プロジェクト管理者のみ）`],
    [/^mengubah (.+?): (.*) →$/, (m, t) => `changed ${t(m[1])}: ${t(m[2])} →`, (m, t) => `が${t(m[1])}を変更: ${t(m[2])} →`],
    [/^(.+) \(aktif\)$/, (m) => `${m[1]} (active)`, (m) => `${m[1]}（アクティブ）`],
    [/^(.+) · Admin$/, () => null, (m) => `${m[1]} · 管理者`],
    [/^· (\S+) · diedit$/, (m) => `· ${m[1]} · edited`, (m) => `· ${m[1]} · 編集済み`],
    [/^(?:(\d+)j)? ?(?:(\d+)m)?$/, (m) => (m[1] || m[2]) ? `${m[1] ? m[1] + 'h ' : ''}${m[2] ? m[2] + 'm' : ''}`.trim() : null, (m) => (m[1] || m[2]) ? `${m[1] ? m[1] + '時間' : ''}${m[2] ? m[2] + '分' : ''}` : null],
  ];
  function tr(s) {
    const L = window.LANG;
    if (L === 'id' || !s) return s;
    const t = s.trim(); if (!t) return s;
    let r = D[L][t];
    if (r === undefined) for (const p of P) { const m = t.match(p[0]); if (m) { const v = p[L === 'en' ? 1 : 2](m, T); if (v != null) { r = v; break; } } }
    return r === undefined ? s : s.replace(t, () => r);
  }
  window.tr = tr;
  const SKIP = 'textarea,script,style,.t,[id^="cb"]'; // konten pengguna tidak diterjemahkan
  function walk(root) {
    if (window.LANG === 'id') return;
    const w = document.createTreeWalker(root, 1 | 4); let n = root;
    do {
      if (n.nodeType === 3) { if (!(n.parentElement && n.parentElement.closest(SKIP))) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } }
      else for (const a of ['placeholder', 'title']) { const v = n.getAttribute(a); if (v) { const x = tr(v); if (x !== v) n.setAttribute(a, x); } }
    } while ((n = w.nextNode()));
  }
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) walk(n); }).observe(document.documentElement, { childList: true, subtree: true });
  const _confirm = window.confirm.bind(window); window.confirm = (m) => _confirm(tr(m));

  document.head.insertAdjacentHTML('beforeend', '<style>.lang{width:auto;padding:6px 8px;border-radius:8px}.auth{position:relative}.auth .lang{position:absolute;top:16px;right:16px}</style>');
  window.langSel = () => `<select class="lang" aria-label="Language" onchange="setLang(this.value)">${[['id', 'Bahasa Indonesia'], ['en', 'English'], ['ja', '日本語']].map(([v, l]) => `<option value="${v}" ${v === window.LANG ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  window.setLang = async (l) => {
    window.LANG = l; localStorage.lang = l; document.documentElement.lang = l;
    if (typeof closeM === 'function') closeM();
    if (S.token) { try { await api('/auth/me', { method: 'PUT', body: { lang: l } }); } catch (e) {} boot(); } else location.reload();
  };
  // Setelah login: pilihan bahasa di perangkat ini disimpan ke akun; perangkat baru memakai bahasa akun.
  window.syncLang = () => {
    const u = S.user; if (!u || !u.lang || u.lang === window.LANG) return;
    if (localStorage.lang) api('/auth/me', { method: 'PUT', body: { lang: window.LANG } }).catch(() => {});
    else { window.LANG = u.lang; localStorage.lang = u.lang; document.documentElement.lang = u.lang; }
  };
})();