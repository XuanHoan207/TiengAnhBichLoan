'use strict';

(() => {
  const { page, shell, escape, icon, brand, link, render, notice, selectClass, canvasArt } = ui;

  function enter(role) {
    const saved = sessionStorage.getItem('echo-local-student') || demo.defaultStudentId;
    demo.login(role === 'teacher' ? demo.teacherId : saved, document.querySelector('[name="remember"]')?.checked);
    location.href = role + '-dashboard.html';
  }

  function demoButtons() {
    return '<div class="actions"><button class="button primary" type="button" data-role="student">Vào vai học sinh ' + icon('arrow') + '</button><button class="button secondary" type="button" data-role="teacher">Vào vai giáo viên</button></div>';
  }

  function publicLayout() {
    shell.innerHTML = '<div class="public"><header class="public-header">' + brand +
      '<nav aria-label="Tài khoản">' + link('login.html', 'Đăng nhập', 'quiet') + link('register.html', 'Đăng ký', 'secondary') + '</nav></header><main id="main" tabindex="-1"></main><footer class="footer"><span>Echo English</span><span>Dữ liệu dùng thử trên trình duyệt</span></footer></div>';
  }

  function landing(user) {
    const actions = user ? '<div class="actions">' + link(user.role + '-dashboard.html', 'Về tổng quan', 'primary', 'arrow') + '<button class="button secondary" type="button" data-logout>Thoát phiên thử</button></div>' : demoButtons();
    render('<section class="landing-hero card"><div class="landing-text">' +
      '<h1>Luyện nghe.<br><span>Tự tin nói.</span></h1><p>Học tiếng Anh qua bài phát biểu thực tế. Nghe, làm bài và luyện nhắc lại theo nhịp của bạn.</p>' +
      actions + '</div>' + canvasArt() + '</section>' +
      '<section class="landing-courses" aria-labelledby="sample-heading"><div class="section-title"><h2 id="sample-heading">Bài học mẫu</h2></div><div class="grid two">' +
      '<article class="card pad feature">' + ui.typeIcon('listening') + '<div><h3>Leadership, Resilience &amp; Personal Growth</h3><p>Listening · 3 phần · 38 câu</p></div></article>' +
      '<article class="card pad feature">' + ui.typeIcon('shadowing') + '<div><h3>Leadership Speech</h3><p>Shadowing · Taylor Swift · 01:34–04:18</p></div></article></div></section>');
    document.querySelector('[data-logout]')?.addEventListener('click', () => { demo.logout(); location.reload(); });
  }

  function authForm(register) {
    const state = demo.read();
    const password = '<label>Mật khẩu <input type="password" required minlength="6" name="password" autocomplete="' + (register ? 'new-password' : 'current-password') + '" placeholder="Ít nhất 6 ký tự mẫu"></label>';
    const specific = register ? '<div class="grid two"><label>Họ và tên <input name="fullName" required maxlength="80" autocomplete="name"></label><label>Nickname <input name="nickname" required maxlength="24" autocomplete="nickname"></label></div>' +
      '<label>Lớp đang học <select name="classId" required><option value="">Chọn lớp</option>' + selectClass(state.classes, '') + '</select></label>' : '';
    const main = render('<section class="auth-card card"><h1>' + (register ? 'Đăng ký học sinh' : 'Đăng nhập') + '</h1>' + notice('Bản dùng thử cục bộ. Hãy dùng thông tin mẫu.') +
      '<form id="auth-form" class="form-stack">' + specific + '<label>Email <input name="email" type="email" required autocomplete="email" placeholder="ban@example.test"></label>' +
      password + (register ? '' : '<div class="split"><label class="inline"><input type="checkbox" name="remember"> Ghi nhớ phiên dùng thử</label><button type="button" id="reset" class="text-button">Quên mật khẩu?</button></div>') +
      '<p id="auth-message" role="status" hidden></p><button class="button primary" type="submit">' + (register ? 'Tạo hồ sơ dùng thử' : 'Mở phiên dùng thử') + icon('arrow') + '</button></form>' +
      '<div class="auth-alternate">' + (register ? '<p>Đã có hồ sơ mẫu? <a href="login.html">Đăng nhập</a></p>' : '<p>Truy cập nhanh bằng tài khoản mẫu</p>' + demoButtons() + '<p>Chưa có hồ sơ? <a href="register.html">Đăng ký học sinh</a></p>') + '</div></section>');
    const message = main.querySelector('#auth-message');
    function feedback(text) {
      message.hidden = false;
      message.className = 'notice amber';
      message.textContent = text;
    }
    main.querySelector('#reset')?.addEventListener('click', () => feedback('Khôi phục mật khẩu sẽ dùng xác thực Firebase khi được kết nối.'));
    main.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const email = fields.get('email').trim().toLowerCase();
      const existing = demo.read().users.find(user => user.email === email);
      if (!register) {
        if (!existing) {
          feedback('Hãy tạo hồ sơ dùng thử hoặc chọn một tài khoản mẫu bên dưới.');
          return;
        }
        demo.login(existing.uid, fields.has('remember'));
        location.href = existing.role + '-dashboard.html';
        return;
      }
      if (existing) {
        feedback('Email mẫu này đã có hồ sơ trên trình duyệt.');
        return;
      }
      const fullName = fields.get('fullName').trim();
      const nickname = fields.get('nickname').trim();
      if (!fullName || !nickname) { feedback('Hãy điền họ tên và nickname.'); return; }
      const uid = demo.id();
      const classId = fields.get('classId');
      demo.change(data => {
        data.users.push({ uid, email, fullName, nickname, role: 'student', status: 'active' });
        data.classMemberships.push({ studentId: uid, classId, status: 'active', joinedAt: Date.now() });
      });
      sessionStorage.setItem('echo-local-student', uid);
      demo.login(uid);
      location.href = 'student-dashboard.html';
    };
  }

  try {
    publicLayout();
    if (page === 'index') landing(demo.session());
    else authForm(page === 'register');
    shell.querySelectorAll('button[data-role]').forEach(button => { button.onclick = () => enter(button.dataset.role); });
  } catch (error) {
    ui.failure(error);
  }
})();

