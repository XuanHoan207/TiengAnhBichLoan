'use strict';

const ui = (() => {
  const page = document.body.dataset.page;
  const role = document.body.dataset.role;
  const query = new URLSearchParams(location.search);
  const shell = document.querySelector('#shell');
  const paths = {
    wave: '<path d="M3 12h2m2-4v8m3-12v16m4-13v10m3-7v4m4-2h-2"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M8 7h8m-8 4h6"/>',
    history: '<path d="M3 12a9 9 0 1 1 2.5 6.3M3 5v7h7m2-5v6l4 2"/>',
    trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-4 2h8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 5a3 3 0 0 1 0 6m3 3a4 4 0 0 1 3 4v2"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
    headphones: '<path d="M3 15v-3a9 9 0 0 1 18 0v3M3 15a2 2 0 0 1 2-2h2v7H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v7h2a2 2 0 0 0 2-2z"/>',
    mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chart: '<path d="M4 3v17h17M9 16v-4m5 4V8m5 8V5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M10 3H4v18h6m4-14 5 5-5 5m-6-5h11"/>',
    play: '<path d="m8 5 12 7-12 7z"/>',
    paper: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  };
  const studentNav = [
    ['student-dashboard', 'home', 'Tổng quan'], ['student-assignments', 'book', 'Bài tập của tôi'],
    ['submission-history', 'history', 'Lịch sử bài nộp'], ['student-leaderboard', 'trophy', 'Bảng thành tích'],
  ];
  const teacherNav = [
    ['teacher-dashboard', 'home', 'Tổng quan'], ['classes', 'grid', 'Quản lý lớp'], ['students', 'users', 'Học sinh'],
    ['teacher-assignments', 'book', 'Quản lý bài tập'], ['submissions', 'paper', 'Theo dõi bài nộp'],
    ['statistics', 'chart', 'Thống kê'], ['teacher-leaderboard', 'trophy', 'Bảng thành tích'],
  ];
  const activeParents = {
    'student-assignment-detail': 'student-assignments', listening: 'student-assignments', shadowing: 'student-assignments',
    'submission-detail': 'submission-history', 'class-detail': 'classes', 'create-assignment': 'teacher-assignments',
    'edit-assignment': 'teacher-assignments', 'teacher-assignment-detail': 'teacher-assignments',
    grading: 'submissions', 'shadowing-results': 'submissions',
  };
  const statuses = {
    new: ['Chưa làm', 'blue'], in_progress: ['Đang làm', 'amber'], submitted: ['Đã nộp', 'blue'],
    grading: ['Đang chấm', 'amber'], graded: ['Đã chấm', 'green'], returned: ['Đã phản hồi', 'green'],
    expired: ['Quá hạn', 'red'], upcoming: ['Chưa mở', 'muted'], draft: ['Bản nháp', 'muted'],
    published: ['Đang giao', 'green'], closed: ['Đã đóng', 'muted'], archived: ['Lưu trữ', 'muted'],
    active: ['Đang học', 'green'], inactive: ['Ngừng hoạt động', 'muted'],
  };
  const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  const shortFormat = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
  const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
  const href = (pageName, values = {}) => pageName + '.html' + (Object.keys(values).length ? '?' + new URLSearchParams(values) : '');
  const link = (url, label, kind = '', glyph = '') => '<a class="button ' + kind + '" href="' + escape(url) + '">' + escape(label) + (glyph ? icon(glyph) : '') + '</a>';
  const badge = (label, color = 'muted') => '<span class="badge ' + color + '">' + escape(label) + '</span>';
  const status = value => badge(...(statuses[value] || [value, 'muted']));
  const kind = type => type === 'shadowing' ? 'Shadowing' : 'Listening';
  const groupName = (state, classId) => state.classes.find(item => item.classId === classId)?.className || '—';
  const date = value => value ? dateFormat.format(value) : '—';
  const number = value => numberFormat.format(value);
  const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(value => String(value).padStart(2, '0')).join(':');
  const score = result => result?.score == null ? '—' : number(result.score) + '/' + number(result.maxScore);
  const initials = value => escape((value || 'E').trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase());
  const brand = '<a class="brand" href="index.html"><span class="brand-icon">' + icon('wave') + '</span><span>Echo<span class="brand-accent">English</span></span></a>';
  const notice = (message, color = 'blue') => '<p class="notice ' + color + '" role="status">' + escape(message) + '</p>';
  const empty = (message, detail = '', action = '') => '<div class="empty"><span class="empty-icon">' + icon('book') + '</span><strong>' + escape(message) + '</strong>' + (detail ? '<p>' + escape(detail) + '</p>' : '') + action + '</div>';
  const intro = (title, detail, action = '') => '<div class="intro"><div><h1>' + escape(title) + '</h1>' + (detail ? '<p>' + escape(detail) + '</p>' : '') + '</div>' + action + '</div>';
  const back = (url, label) => '<a class="back" href="' + escape(url) + '">' + icon('back') + escape(label) + '</a>';
  const typeIcon = type => '<span class="type-icon ' + (type === 'shadowing' ? 'lavender' : 'blue') + '">' + icon(type === 'shadowing' ? 'mic' : 'headphones') + '</span>';
  const sectionTitle = (title, action = '') => '<div class="section-title"><h2>' + escape(title) + '</h2>' + action + '</div>';
  const progress = (value, total, label) => '<progress value="' + value + '" max="' + Math.max(total, 1) + '" aria-label="' + escape(label) + '"></progress>';
  const stat = (label, value, glyph, color = 'blue', hint = '') => '<article class="stat card"><div class="stat-top"><span class="stat-icon ' + color + '">' + icon(glyph) + '</span><span>' + escape(label) + '</span></div><strong>' + escape(value) + '</strong>' + (hint ? '<small>' + escape(hint) + '</small>' : '') + '</article>';
  const table = (headers, rows) => '<div class="table-wrap"><table><thead><tr>' + headers.map(header => '<th scope="col">' + escape(header) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const option = (value, label, current) => '<option value="' + escape(value) + '"' + (value === current ? ' selected' : '') + '>' + escape(label) + '</option>';
  const selectClass = (groups, current, all) => (all ? option('', all, current) : '') + groups.map(group => option(group.classId, group.className, current)).join('');

  function layout(user) {
    const home = role + '-dashboard';
    const nav = role === 'teacher' ? teacherNav : studentNav;
    const profile = role === 'teacher' ? '' : '<a class="nav-link ' + (page === 'profile' ? 'active' : '') + '" href="profile.html" title="Hồ sơ cá nhân">' + icon('user') + '<span>Hồ sơ cá nhân</span></a>';
    const items = nav.map(([path, glyph, title]) => {
      const current = path === (activeParents[page] || page);
      return '<a href="' + href(path) + '" class="nav-link ' + (current ? 'active' : '') + '" title="' + title + '"' + (current ? ' aria-current="page"' : '') + '>' + icon(glyph) + '<span>' + title + '</span></a>';
    }).join('');
    const unread = demo.read().notifications.some(item => item.userId === user.uid && !item.isRead);
    shell.innerHTML = '<div class="app"><button class="veil" aria-label="Đóng menu" hidden></button><aside class="sidebar" id="navigation">' +
      brand + '<button class="drawer-close icon-button" type="button" aria-label="Đóng menu">' + icon('close') + '</button>' +
      '<nav aria-label="Điều hướng chính"><p class="nav-label">' + (role === 'teacher' ? 'GIÁO VIÊN' : 'HỌC TẬP') + '</p>' + items + '</nav>' +
      '<div class="sidebar-bottom"><div class="side-account">' + profile + '<button type="button" class="nav-link" data-logout title="Đăng xuất">' + icon('logout') + '<span>Đăng xuất</span></button></div>' +
      '<div class="demo-note"><span></span> Phiên dùng thử</div></div></aside><div class="workspace"><header class="topbar">' +
      '<div class="breadcrumbs"><button type="button" class="icon-button drawer-toggle" aria-controls="navigation" aria-expanded="false" aria-label="Mở menu">' + icon('menu') + '</button><a href="' + href(home) + '">' + (role === 'teacher' ? 'Không gian giáo viên' : 'Không gian học sinh') + '</a><span class="crumb-divider">/</span><span>' + escape(document.title.split(' | ')[0]) + '</span></div>' +
      '<div class="top-actions">' + (role === 'student' ? '<a class="icon-button bell" href="notifications.html" aria-label="Thông báo">' + icon('bell') + (unread ? '<i></i>' : '') + '</a>' : '') +
      '<a class="top-profile" href="' + (role === 'student' ? 'profile.html' : href(home)) + '"><span class="avatar">' + initials(user.nickname) + '</span><span class="profile-label"><strong>' + escape(user.nickname) + '</strong><small>' + (role === 'teacher' ? 'Giáo viên' : 'Học sinh') + '</small></span></a>' +
      '</div></header><main id="main" class="content" tabindex="-1"></main><footer class="footer"><span>Echo English</span><span>Dữ liệu dùng thử trên trình duyệt</span></footer></div></div>';
    const toggle = shell.querySelector('.drawer-toggle');
    const veil = shell.querySelector('.veil');
    const sidebar = shell.querySelector('.sidebar');
    const close = shell.querySelector('.drawer-close');
    function drawer(open) {
      sidebar.classList.toggle('open', open);
      veil.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      (open ? close : toggle).focus();
    }
    toggle.onclick = () => drawer(true);
    close.onclick = veil.onclick = () => drawer(false);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && sidebar.classList.contains('open')) drawer(false);
    });
    shell.querySelector('[data-logout]').onclick = () => { demo.logout(); location.href = 'index.html'; };
    const offline = () => {
      document.querySelector('#offline')?.remove();
      if (!navigator.onLine) {
        const node = document.createElement('p');
        node.id = 'offline';
        node.className = 'notice amber';
        node.textContent = 'Đang ngoại tuyến. Dữ liệu dùng thử vẫn lưu trên thiết bị.';
        document.querySelector('.topbar').after(node);
      }
    };
    addEventListener('offline', offline);
    addEventListener('online', offline);
    offline();
  }

  function render(content) {
    const main = document.querySelector('#main');
    main.classList.add('ready');
    main.innerHTML = content;
    return main;
  }

  function toast(message, color = 'green') {
    let node = document.querySelector('#toast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'toast';
      node.setAttribute('role', 'status');
      document.body.append(node);
    }
    node.className = 'toast ' + color;
    node.textContent = message;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.remove(), 4500);
  }

  function confirm(title, message, label) {
    const dialog = document.createElement('dialog');
    dialog.innerHTML = '<form method="dialog"><h2>' + escape(title) + '</h2><p>' + escape(message) + '</p><div class="actions"><button class="button secondary" value="cancel" autofocus>Quay lại</button><button class="button primary" value="ok">' + escape(label) + '</button></div></form>';
    document.body.append(dialog);
    return new Promise(resolve => {
      dialog.addEventListener('close', () => { resolve(dialog.returnValue === 'ok'); dialog.remove(); }, { once: true });
      dialog.showModal();
    });
  }

  function start(views) {
    try {
      const user = demo.session();
      if (!user || user.role !== role) {
        shell.innerHTML = '<main id="main" class="gate">' + brand + empty(user ? 'Bạn đang ở khu vực của vai trò khác' : 'Mở phiên dùng thử để tiếp tục', '', link(user ? href(user.role + '-dashboard') : 'login.html', user ? 'Về tổng quan' : 'Mở phiên dùng thử', 'primary', 'arrow')) + '</main>';
        return;
      }
      layout(user);
      Promise.resolve(views[page](user)).catch(failure);
    } catch (error) {
      failure(error);
    }
  }

  function failure(error) {
    console.error(error);
    render(empty('Không thể tải giao diện', 'Hãy tải lại trang để thử lại.', link(location.href, 'Tải lại', 'secondary')));
  }

  function pager(container, items, renderItems, size = 8) {
    let index = 0;
    function draw() {
      const pages = Math.max(Math.ceil(items.length / size), 1);
      container.innerHTML = renderItems(items.slice(index * size, (index + 1) * size));
      if (pages < 2) return;
      container.insertAdjacentHTML('beforeend', '<div class="pager"><button type="button" class="button secondary" data-step="-1"' + (index === 0 ? ' disabled' : '') + '>Trước</button><span>Trang ' + (index + 1) + '/' + pages + '</span><button type="button" class="button secondary" data-step="1"' + (index + 1 === pages ? ' disabled' : '') + '>Sau</button></div>');
      container.querySelectorAll('[data-step]').forEach(button => {
        button.onclick = () => { index += Number(button.dataset.step); draw(); container.querySelector('[data-step]:enabled')?.focus(); };
      });
    }
    draw();
  }

  function canvasArt() {
    const columns = Array.from({ length: 25 }, (_, index) => {
      const height = 12 + Math.round(90 * Math.abs(Math.sin(index * .62 + .7)) * Math.sin((index + 1) * Math.PI / 27));
      return '<i style="--height:' + height + 'px"></i>';
    }).join('');
    return '<div class="hero-art" aria-hidden="true"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-orbit orbit-three"></div><div class="signal">' + columns + '</div><span class="art-chip chip-a">' + icon('headphones') + '</span><span class="art-chip chip-b">' + icon('mic') + '</span><span class="art-spark spark-one"></span><span class="art-spark spark-two"></span></div>';
  }

  function leaderboard(user) {
    const state = demo.read();
    const classes = role === 'teacher' ? demo.teacherClasses(state, user.uid) : demo.studentClasses(state, user.uid);
    const main = render(intro('Bảng thành tích', 'Theo dõi kết quả theo lớp hoặc toàn hệ thống.') +
      '<section class="card pad"><div class="filters"><label>Phạm vi <select id="scope">' + selectClass(classes, '', 'Toàn hệ thống') + '</select></label></div><div id="rankings"></div></section>');
    function draw() {
      const entries = demo.rankings(state, main.querySelector('#scope').value);
      pager(main.querySelector('#rankings'), entries.map((item, index) => ({ ...item, rank: index + 1 })), rows => rows.length
        ? table(['Hạng', 'Nickname', 'Bài hoàn thành', 'Tổng điểm'], rows.map(item => [
          '<span class="rank rank-' + item.rank + '">' + item.rank + '</span>',
          '<span class="person"><span class="avatar">' + initials(item.nickname) + '</span><strong>' + escape(item.nickname) + '</strong>' + (item.uid === user.uid ? badge('Bạn', 'blue') : '') + '</span>',
          item.completedAssignments, '<strong>' + number(item.totalScore) + '</strong>',
        ])) : empty('Chưa có kết quả xếp hạng'));
    }
    main.querySelector('#scope').onchange = draw;
    draw();
  }

  async function media(element, path) {
    if (!path) {
      element.replaceWith(document.createTextNode('Chưa có tệp phát.'));
      return;
    }
    const showError = message => {
      const error = document.createElement('p');
      error.className = 'notice amber';
      error.setAttribute('role', 'status');
      error.textContent = message;
      element.after(error);
    };
    element.addEventListener('error', () => {
      showError('Không phát được tệp. Kiểm tra thư mục File tải lên hoặc định dạng tệp.');
    }, { once: true });
    try {
      const url = await demo.openFile(path);
      element.src = url;
      if (url.startsWith('blob:')) addEventListener('pagehide', () => URL.revokeObjectURL(url), { once: true });
    } catch (error) {
      showError(error.message);
    }
  }

  function formatTime(assignment) {
    return clock(assignment.startTime) + '–' + clock(assignment.endTime);
  }

  return { page, role, query, shell, escape, icon, href, link, badge, status, statuses, kind, groupName, date,
    shortDate: value => value ? shortFormat.format(value) : '—', number, clock, score, initials, brand, notice,
    empty, intro, back, typeIcon, sectionTitle, progress, stat, table, option, selectClass, render, toast, confirm,
    start, failure, pager, canvasArt, leaderboard, media, formatTime };
})();

