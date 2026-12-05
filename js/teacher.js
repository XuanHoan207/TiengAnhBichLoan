'use strict';

(() => {
  const { escape, icon, href, link, badge, status, kind, groupName, date, number, score, initials, notice, empty,
    intro, back, typeIcon, sectionTitle, progress, stat, table, option, selectClass, render, toast, confirm, pager,
    canvasArt, leaderboard, media, formatTime, query } = ui;
  const person = user => '<span class="person"><span class="avatar">' + initials(user?.nickname) + '</span><strong>' + escape(user?.fullName || 'Học sinh') + '</strong></span>';
  const assignmentLink = assignment => href('teacher-assignment-detail', { id: assignment.assignmentId });
  const resultLink = result => href(result.type === 'shadowing' ? 'shadowing-results' : 'grading', { id: result.submissionId });
  const createLink = () => link('create-assignment.html', 'Tạo bài tập', 'primary', 'plus');
  const ownership = (state, user) => state.assignments.filter(item => item.teacherId === user.uid);
  const studentsFor = (state, classIds) => state.classMemberships.filter(item => classIds.includes(item.classId) && item.status === 'active');

  function getAssignment(user, missing = true) {
    const state = demo.read();
    const assignment = ownership(state, user).find(item => item.assignmentId === query.get('id'));
    if (!assignment && missing) render(back('teacher-assignments.html', 'Quản lý bài tập') + empty('Bài tập không có trong khu vực này'));
    return assignment;
  }

  function roster(state, user, classId, assignmentId) {
    const validClasses = demo.teacherClasses(state, user.uid).map(item => item.classId);
    const owned = new Set(ownership(state, user).filter(item => ['published', 'closed'].includes(item.status)).map(item => item.assignmentId));
    const targets = state.assignmentTargets.filter(target => owned.has(target.assignmentId) && validClasses.includes(target.classId) &&
      (!classId || target.classId === classId) && (!assignmentId || target.assignmentId === assignmentId));
    return targets.flatMap(target => {
      const assignment = state.assignments.find(item => item.assignmentId === target.assignmentId);
      return studentsFor(state, [target.classId]).flatMap(member => {
        const student = state.users.find(item => item.uid === member.studentId);
        if (!student) return [];
        const results = demo.attempts(state, student.uid, target.assignmentId, target.classId);
        const latest = [...results].sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))[0];
        return [{ assignment, target, student, latest, results }];
      });
    });
  }

  function dashboard(user) {
    const state = demo.read();
    const groups = demo.teacherClasses(state, user.uid);
    const assignments = ownership(state, user);
    const rows = roster(state, user);
    const members = new Set(studentsFor(state, groups.map(group => group.classId)).map(member => member.studentId));
    const completed = rows.filter(row => row.latest?.submittedAt).length;
    const activity = rows.flatMap(row => row.results.filter(result => result.submittedAt).map(result => ({ ...row, result })))
      .sort((a, b) => b.result.submittedAt - a.result.submittedAt).slice(0, 5);
    render('<section class="dashboard-hero card"><div><p class="hero-meta">' + icon('grid') + ' Không gian giáo viên</p><h1>Quản lý lớp học</h1>' +
      '<p>Giao bài Listening, Shadowing và theo dõi tiến độ nộp bài theo lớp.</p>' + createLink() + '</div>' + canvasArt() + '</section>' +
      '<section class="grid four metrics" aria-label="Tổng quan giảng dạy">' + stat('Lớp phụ trách', groups.length, 'grid') + stat('Học sinh', members.size, 'users', 'lavender') +
      stat('Tổng số bài tập', assignments.length, 'book', 'amber') + stat('Tỷ lệ hoàn thành', (rows.length ? Math.round(completed / rows.length * 100) : 0) + '%', 'chart', 'green') + '</section>' +
      '<div class="dashboard-columns"><section class="card pad">' + sectionTitle('Bài nộp gần đây', link('submissions.html', 'Xem tất cả', 'quiet', 'arrow')) +
      (activity.length ? table(['Học sinh', 'Bài tập', 'Lớp', 'Điểm'], activity.map(({ student, assignment, target, result }) => [
        person(student), '<a href="' + escape(resultLink(result)) + '">' + escape(assignment.title) + '</a>', escape(groupName(state, target.classId)), score(result),
      ])) : empty('Chưa có bài nộp')) + '</section><aside class="card pad stack">' + sectionTitle('Tiến độ lớp') +
      '<p><strong>' + completed + '/' + rows.length + '</strong> lượt giao đã có bài nộp</p>' + progress(completed, rows.length, 'Tỷ lệ hoàn thành') +
      '<p class="muted">' + (rows.length - completed) + ' lượt chưa nộp</p>' + link('statistics.html', 'Xem thống kê', 'secondary full', 'arrow') + '</aside></div>');
  }

  function classes(user) {
    const state = demo.read();
    const groups = demo.teacherClasses(state, user.uid);
    const main = render(intro('Quản lý lớp', 'Xem danh sách lớp và học sinh bạn phụ trách.') + '<div class="grid three">' +
      groups.map(group => '<article class="card pad stack"><div class="split"><span class="stat-icon blue">' + icon('users') + '</span>' + status(group.status) +
        '</div><h2>' + escape(group.className) + '</h2><p class="muted">' + studentsFor(state, [group.classId]).length +
        ' học sinh · ' + state.assignmentTargets.filter(item => item.classId === group.classId && item.status === 'published').length + ' bài đang giao</p>' +
        link(href('class-detail', { id: group.classId }), 'Xem lớp', 'secondary', 'arrow') + '</article>').join('') + '</div>' +
      (groups.length ? '' : empty('Chưa có lớp phụ trách')));
    return main;
  }

  function classDetail(user) {
    const state = demo.read();
    const group = demo.teacherClasses(state, user.uid).find(item => item.classId === query.get('id'));
    if (!group) { render(back('classes.html', 'Quản lý lớp') + empty('Lớp không có trong khu vực này')); return; }
    const id = group.classId;
    const rows = roster(state, user, id);
    const finished = rows.filter(row => row.latest?.submittedAt).length;
    const members = studentsFor(state, [id]);
    const main = render(back('classes.html', 'Quản lý lớp') + intro(group.className, members.length + ' học sinh đang học',
      link(href('statistics', { class: id }), 'Thống kê lớp', 'secondary', 'chart')) +
      '<section class="card pad stack"><h2>Tiến độ nộp bài</h2><p>' + finished + '/' + rows.length + ' lượt giao đã nộp</p>' + progress(finished, rows.length, 'Tiến độ nộp bài') +
      '</section><section class="card pad spaced"><h2>Danh sách học sinh</h2><div id="members"></div></section>');
    listMembers(main.querySelector('#members'), state, members);
  }

  function listMembers(container, state, members) {
    pager(container, members, rows => rows.length ? table(['Họ và tên', 'Nickname', 'Lớp', 'Trạng thái'], rows.map(member => {
      const student = state.users.find(item => item.uid === member.studentId);
      return [person(student), escape(student?.nickname), escape(groupName(state, member.classId)), status(member.status)];
    })) : empty('Chưa có học sinh phù hợp'));
  }

  function students(user) {
    const state = demo.read();
    const groups = demo.teacherClasses(state, user.uid);
    const participants = state.classMemberships.filter(item => groups.some(group => group.classId === item.classId));
    const main = render(intro('Học sinh', 'Tra cứu học sinh theo tên thật, nickname hoặc lớp.') +
      '<section class="card pad"><div class="filters"><label>Tìm học sinh <input id="name" type="search" placeholder="Tên hoặc nickname"></label>' +
      '<label>Lớp <select id="group">' + selectClass(groups, '', 'Tất cả lớp') + '</select></label></div><div id="members"></div></section>');
    function draw() {
      const group = main.querySelector('#group').value;
      const term = main.querySelector('#name').value.trim().toLowerCase();
      listMembers(main.querySelector('#members'), state, participants.filter(member => {
        const user = state.users.find(item => item.uid === member.studentId);
        return (!group || member.classId === group) && (user?.fullName + ' ' + user?.nickname).toLowerCase().includes(term);
      }));
    }
    main.querySelector('.filters').oninput = draw;
    draw();
  }

  function assignmentList(user) {
    const state = demo.read();
    const items = ownership(state, user);
    const main = render(intro('Quản lý bài tập', 'Xem, chuẩn bị và giao bài theo từng lớp.', createLink()) +
      '<section class="card pad"><div class="filters"><label>Tìm bài <input type="search" id="search" placeholder="Nhập tên bài"></label>' +
      '<label>Loại bài <select id="type">' + option('', 'Tất cả loại') + option('listening', 'Listening') + option('shadowing', 'Shadowing') +
      '</select></label><label>Trạng thái <select id="status">' + option('', 'Tất cả trạng thái') +
      ['draft', 'published', 'closed', 'archived'].map(value => option(value, ui.statuses[value][0])).join('') + '</select></label></div><div id="assignment-list"></div></section>');
    function draw() {
      const term = main.querySelector('#search').value.trim().toLowerCase();
      const type = main.querySelector('#type').value;
      const selected = main.querySelector('#status').value;
      pager(main.querySelector('#assignment-list'), items.filter(item => item.title.toLowerCase().includes(term) &&
        (!type || type === item.type) && (!selected || selected === item.status)), rows => rows.length ? table(['Bài tập', 'Loại bài', 'Lớp nhận', 'Trạng thái', ''], rows.map(item => [
        '<a href="' + escape(assignmentLink(item)) + '"><strong>' + escape(item.title) + '</strong></a>', badge(kind(item.type), item.type === 'shadowing' ? 'lavender' : 'blue'),
        state.assignmentTargets.filter(target => target.assignmentId === item.assignmentId && target.status === 'published').length, status(item.status),
        link(assignmentLink(item), 'Chi tiết', 'quiet', 'arrow'),
      ])) : empty('Không có bài tập phù hợp'));
    }
    main.querySelector('.filters').oninput = draw;
    draw();
  }

  async function assignmentDetail(user) {
    const assignment = getAssignment(user);
    if (!assignment) return;
    const state = demo.read();
    const targets = state.assignmentTargets.filter(item => item.assignmentId === assignment.assignmentId);
    const editLink = link(href('edit-assignment', { id: assignment.assignmentId }), assignment.status === 'draft' ? 'Chỉnh sửa bản nháp' : 'Xem đề và đáp án', 'secondary');
    const lifecycle = assignment.status === 'published' ? ['closed', 'Đóng bài'] : assignment.status === 'closed' ? ['archived', 'Lưu trữ bài'] : null;
    const main = render(back('teacher-assignments.html', 'Quản lý bài tập') + intro(assignment.title, assignment.description || '', editLink) +
      '<div class="grid detail-columns"><section class="card pad stack"><div class="split"><div class="feature">' + typeIcon(assignment.type) +
      '<div><h2>' + kind(assignment.type) + '</h2><p>Phiên bản ' + assignment.version + '</p></div></div>' + status(assignment.status) +
      '</div>' + (assignment.type === 'shadowing' ? '<p>Đoạn luyện mẫu ' + formatTime(assignment) + '</p>' : '<p>' + (assignment.questions || []).length + ' câu hỏi</p>') +
      '<div class="actions">' + link(href('submissions', { assignment: assignment.assignmentId }), 'Xem bài nộp', 'primary', 'arrow') +
      (lifecycle ? '<button class="button secondary" type="button" id="lifecycle">' + lifecycle[1] + '</button>' : '') + '</div></section>' +
      '<aside class="card pad stack"><h2>Tài liệu</h2><div id="resources"></div></aside></div>' +
      '<section class="card pad spaced stack"><h2>Lớp nhận bài</h2>' + (targets.length ? table(['Lớp', 'Mở bài', 'Hạn nộp', 'Số lần làm', 'Trạng thái'],
        targets.map(target => [escape(groupName(state, target.classId)), date(target.startAt), date(target.deadline), target.maxAttempts, status(target.status)])) : empty('Bài chưa được giao')) + '</section>');
    main.querySelector('#lifecycle')?.addEventListener('click', async () => {
      if (!await confirm(lifecycle[1] + '?', 'Thao tác áp dụng cho tất cả lớp nhận bài.', lifecycle[1])) return;
      try {
        demo.change(data => {
          const latest = data.assignments.find(item => item.assignmentId === assignment.assignmentId && item.teacherId === user.uid);
          if (!latest || latest.status !== assignment.status) throw new Error('Trạng thái bài đã thay đổi.');
          latest.status = lifecycle[0];
          data.assignmentTargets.filter(item => item.assignmentId === latest.assignmentId).forEach(item => { item.status = 'closed'; });
        });
        assignmentDetail(user);
      } catch (error) { toast(error.message, 'red'); }
    });
    const files = Object.values(assignment.files || {});
    if (assignment.template && !assignment.files?.question) files.push({ fileName: 'Leadership_Worksheet.docx', storagePath: worksheet.worksheetPath });
    if (assignment.template && !assignment.files?.media) files.push({ fileName: 'Video bài nghe gốc', storagePath: worksheet.videoPath });
    main.querySelector('#resources').innerHTML = files.length ? '<ul class="file-list">' + (await Promise.all(files.map(async file => {
      const fileUrl = await demo.openFile(file.storagePath).catch(() => '');
      return '<li>' + (fileUrl ? '<a href="' + escape(fileUrl) + '" download="' + escape(file.fileName) + '">' + icon('download') + escape(file.fileName) + '</a>' : escape(file.fileName)) + '</li>';
    }))).join('') + '</ul>' : '<p class="muted">Chưa đính kèm tệp.</p>';
  }


  function editor(user) {
    const editing = ui.page === 'edit-assignment';
    const existing = editing ? getAssignment(user) : null;
    if (editing && !existing) return;
    const state = demo.read();
    const assignmentId = existing?.assignmentId || demo.id();
    const readonly = Boolean(existing && existing.status !== 'draft');
    const groups = demo.teacherClasses(state, user.uid);
    const selectTargets = state.assignmentTargets.filter(target => target.assignmentId === assignmentId);
    let questions = structuredClone(existing?.questions || []);
    let keys = { ...state.assignmentAnswerKeys[assignmentId] };
    let preview = readonly;
    const timestamp = value => value ? new Date(value + 7 * 3600_000).toISOString().slice(0, 16) : '';
    const fromInput = value => value ? Date.parse(value + ':00+07:00') : null;
    const fileField = (key, label, accept) => '<label>' + label + '<input type="file" name="' + key + '" accept="' + accept + '">' +
      (existing?.files?.[key] ? '<small>Đã chọn ' + escape(existing.files[key].fileName) + '</small>' : '') + '</label>';
    const main = render(back(existing ? assignmentLink(existing) : 'teacher-assignments.html', existing ? 'Chi tiết bài tập' : 'Quản lý bài tập') +
      intro(readonly ? 'Xem đề và đáp án' : (editing ? 'Chỉnh sửa bài tập' : 'Tạo bài tập'),
        readonly ? 'Nội dung đề đã được khóa khi xuất bản.' : 'Soạn nội dung, đính kèm tệp và thiết lập thời hạn theo lớp.') +
      '<form id="editor" class="stack"><div class="grid detail-columns"><section class="card pad form-stack"><h2>Thông tin bài tập</h2>' +
      '<fieldset class="form-stack flat"' + (readonly ? ' disabled' : '') + '><label>Tên bài tập <input name="title" required maxlength="150" value="' + escape(existing?.title) + '"></label>' +
      '<label>Mô tả <textarea name="description" rows="3" maxlength="1000">' + escape(existing?.description) + '</textarea></label>' +
      '<div class="grid two"><label>Loại bài <select name="type">' + option('listening', 'Listening', existing?.type) + option('shadowing', 'Shadowing', existing?.type) +
      '</select></label><label>Số lần làm mặc định <input name="maxAttempts" type="number" min="1" max="20" required value="' + (existing?.maxAttempts || 2) + '"></label></div>' +
      '<label class="inline"><input name="late" type="checkbox"' + (existing?.lateSubmissionAllowed ? ' checked' : '') + '> Cho phép nộp muộn</label>' +
      '<div class="grid two" id="clip"><label>Bắt đầu (giây) <input type="number" name="startTime" min="0" value="' + (existing?.startTime ?? 94) + '"></label>' +
      '<label>Kết thúc (giây) <input type="number" name="endTime" min="1" value="' + (existing?.endTime ?? 258) + '"></label></div></fieldset></section>' +
      '<section class="card pad form-stack"><h2>Tệp bài tập</h2><fieldset class="form-stack flat"' + (readonly ? ' disabled' : '') + '>' +
      fileField('question', 'Đề bài (DOCX, PDF)', '.docx,.pdf') + fileField('media', 'Tệp nghe (MP3, WAV, MP4, WebM)', '.mp3,.wav,.mp4,.webm,.m4a') +
      '</fieldset><div id="key-import" class="stack">' +
      (existing?.template ? '<label>Nhập đáp án mẫu (DOCX) <input type="file" id="key-file" accept=".docx"></label>' : readonly ? '' :
        fileField('answer', 'Tệp đáp án tham khảo (DOCX, PDF)', '.docx,.pdf')) +
      '<p id="key-message" class="muted" role="status">' + (Object.keys(keys).length ? 'Đã có đáp án trên trình duyệt.' :
        existing?.template ? 'Chọn Leadership_Answer_Key.docx từ thư mục File tải lên.' : '') + '</p></div></section></div>' +
      '<section id="question-section" class="card pad stack">' + sectionTitle('Câu hỏi Listening', readonly ? '' :
        '<button type="button" class="button secondary" id="preview">Xem trước đề</button>') + '<div id="questions"></div>' +
      (readonly ? '' : '<button type="button" class="button secondary" id="add-question">' + icon('plus') + ' Thêm câu hỏi</button>') + '</section>' +
      (readonly ? '' : '<section class="card pad stack"><h2>Lớp và thời hạn</h2><p class="muted">Giờ Việt Nam. Mỗi lớp có thể chọn thời gian mở, hạn nộp và số lần làm riêng.</p>' +
      '<div class="target-list">' + groups.map(group => {
        const target = selectTargets.find(item => item.classId === group.classId);
        return '<section class="target"><label class="inline"><input type="checkbox" data-target="' + group.classId + '"' + (target ? ' checked' : '') + '> ' +
          escape(group.className) + '</label><div class="grid three target-fields"' + (target ? '' : ' hidden') + '>' +
          '<label>Mở bài <input type="datetime-local" name="start-' + group.classId + '" value="' + timestamp(target?.startAt) + '"></label>' +
          '<label>Hạn nộp <input type="datetime-local" name="end-' + group.classId + '" value="' + timestamp(target?.deadline) + '"></label>' +
          '<label>Số lần làm <input type="number" min="1" max="20" name="count-' + group.classId + '" placeholder="Mặc định" value="' + (target?.maxAttempts || '') + '"></label></div></section>';
      }).join('') + '</div></section><div class="actions"><button type="submit" class="button secondary" value="draft">Lưu bản nháp</button>' +
      '<button type="submit" class="button primary" value="published">Xuất bản ' + icon('arrow') + '</button></div>') + '</form>');
    const form = main.querySelector('form');
    const questionArea = main.querySelector('#questions');
    const section = main.querySelector('#question-section');
    const type = form.elements.namedItem('type');

    function questionOrder() {
      const counters = [0, 0, 0, 0];
      questions.sort((a, b) => a.part - b.part);
      questions.forEach(question => { question.order = ++counters[question.part]; });
    }

    function drawQuestions() {
      questionOrder();
      questionArea.innerHTML = questions.length ? '<div class="editor-questions">' + questions.map((question, index) => {
        const heading = '<div class="split"><strong>Part ' + question.part + ' · Câu ' + question.order + '</strong>' +
          (preview ? '' : '<div class="actions"><button class="button soft" type="button" data-move="-1" aria-label="Chuyển câu lên">↑</button>' +
          '<button class="button soft" type="button" data-move="1" aria-label="Chuyển câu xuống">↓</button><button class="button danger-text" type="button" data-remove>Xóa câu</button></div>') + '</div>';
        const details = preview ? '<p lang="en">' + escape(question.content).replace('[[blank]]', '________') + '</p>' +
          (question.options?.length ? '<details><summary>Xem lựa chọn</summary><ul class="word-bank">' + question.options.map(choice => '<li>' + escape(choice.id + '. ' + choice.text) + '</li>').join('') + '</ul></details>' : '') +
          (readonly ? '<p class="muted">Đáp án · ' + escape(keys[question.questionId] || 'Chưa nhập') + '</p>' : '') :
          '<div class="grid three"><label>Phần <select data-field="part">' + [1, 2, 3].map(part => option(String(part), 'Part ' + part, String(question.part))).join('') +
          '</select></label><label>Điểm <input type="number" min="1" max="100" data-field="points" value="' + question.points +
          '"></label><label class="inline"><input type="checkbox" data-field="isRequired"' + (question.isRequired ? ' checked' : '') +
          '> Câu bắt buộc</label></div><label>Nội dung <textarea rows="2" maxlength="500" data-field="content">' + escape(question.content) +
          '</textarea></label><div class="grid two"><label>Lựa chọn, mỗi dòng một mục <textarea data-field="options" rows="2" placeholder="Để trống nếu điền từ">' +
          escape(question.options.map(choice => choice.text).join('\n')) + '</textarea></label><label>Đáp án (A, B… hoặc cụm từ) <input data-field="key" value="' +
          escape(keys[question.questionId]) + '"></label></div>';
        return '<article class="question-editor stack" data-index="' + index + '">' + heading + details + '</article>';
      }).join('') + '</div>' : empty('Chưa có câu hỏi', readonly ? '' : 'Thêm câu hỏi và nhập đáp án trước khi xuất bản.');
    }

    function syncType() {
      section.hidden = type.value !== 'listening';
      main.querySelector('#key-import').hidden = type.value !== 'listening';
      const clip = main.querySelector('#clip');
      clip.hidden = type.value !== 'shadowing';
      clip.querySelectorAll('input').forEach(input => { input.disabled = clip.hidden; });
    }

    type.onchange = syncType;
    syncType();
    drawQuestions();

    for (const check of form.querySelectorAll('[data-target]')) {
      check.onchange = () => { check.closest('.target').querySelector('.target-fields').hidden = !check.checked; };
    }
    main.querySelector('#preview')?.addEventListener('click', event => {
      preview = !preview;
      event.currentTarget.textContent = preview ? 'Quay lại chỉnh sửa' : 'Xem trước đề';
      main.querySelector('#add-question').hidden = preview;
      drawQuestions();
    });
    main.querySelector('#add-question')?.addEventListener('click', () => {
      const questionId = demo.id();
      questions.push({ questionId, part: 1, questionType: 'fill_blank', content: '', options: [], points: 1, isRequired: false });
      drawQuestions();
      questionArea.querySelector('[data-index="' + questions.findIndex(question => question.questionId === questionId) + '"] textarea').focus();
    });

    questionArea.oninput = event => {
      const field = event.target.dataset.field;
      if (!field) return;
      const question = questions[Number(event.target.closest('[data-index]').dataset.index)];
      const value = event.target.value;
      if (field === 'key') keys[question.questionId] = value;
      else if (field === 'options') {
        question.options = value.split(/\r?\n/).map(row => row.trim()).filter(Boolean).slice(0, 26)
          .map((text, index) => ({ id: String.fromCharCode(65 + index), text }));
        question.questionType = question.options.length ? 'multiple_choice' : 'fill_blank';
      } else if (field === 'isRequired') question.isRequired = event.target.checked;
      else if (field === 'part' || field === 'points') question[field] = Number(value);
      else question[field] = value;
      if (field === 'part') drawQuestions();
    };

    questionArea.onclick = event => {
      const button = event.target.closest('[data-move], [data-remove]');
      if (!button) return;
      const index = Number(button.closest('[data-index]').dataset.index);
      if (button.hasAttribute('data-remove')) {
        delete keys[questions[index].questionId];
        questions.splice(index, 1);
      } else {
        const next = index + Number(button.dataset.move);
        if (questions[next]?.part !== questions[index].part) return;
        [questions[index], questions[next]] = [questions[next], questions[index]];
      }
      drawQuestions();
    };

    main.querySelector('#key-file')?.addEventListener('change', async event => {
      const input = event.target;
      if (!input.files[0]) return;
      input.disabled = true;
      const message = main.querySelector('#key-message');
      message.textContent = 'Đang đọc đáp án…';
      try {
        keys = await word.leadershipKey(input.files[0]);
        demo.change(data => { data.assignmentAnswerKeys[assignmentId] = keys; });
        message.textContent = 'Đã nhập đủ 38 đáp án từ ' + input.files[0].name + '.';
        drawQuestions();
        toast('Đã nhập đáp án mẫu.');
      } catch (error) {
        message.textContent = error.message;
        toast(error.message, 'red');
      } finally {
        input.disabled = false;
      }
    });

    form.onsubmit = async event => {
      event.preventDefault();
      if (readonly) return;
      const fields = new FormData(form);
      const publish = event.submitter?.value === 'published';
      const title = fields.get('title').trim();
      const assignmentType = fields.get('type');
      const maxAttempts = Number(fields.get('maxAttempts'));
      const targets = [...form.querySelectorAll('[data-target]:checked')].map(check => {
        const classId = check.dataset.target;
        return { assignmentId, classId, teacherId: user.uid, status: publish ? 'published' : 'draft',
          startAt: fromInput(fields.get('start-' + classId)), deadline: fromInput(fields.get('end-' + classId)),
          maxAttempts: Number(fields.get('count-' + classId)) || maxAttempts };
      });
      const startTime = Number(fields.get('startTime'));
      const endTime = Number(fields.get('endTime'));
      const files = { ...existing?.files };
      const additions = ['question', 'media', 'answer'].map(key => [key, fields.get(key)]).filter(([, file]) => file?.size);
      const validFiles = additions.every(([key, file]) => (key === 'media' ? /\.(mp3|wav|mp4|webm|m4a)$/i : /\.(docx|pdf)$/i).test(file.name));
      if (!title) { toast('Hãy nhập tên bài tập.', 'amber'); return; }
      if (!validFiles) { toast('Định dạng tệp không phù hợp với trường đã chọn.', 'amber'); return; }
      if (targets.some(target => target.startAt && target.deadline && target.startAt >= target.deadline)) {
        toast('Hạn nộp từng lớp phải sau giờ mở bài.', 'amber'); return;
      }
      if (publish && !targets.length) { toast('Hãy chọn ít nhất một lớp nhận bài.', 'amber'); return; }
      if (publish && assignmentType === 'shadowing' && (endTime <= startTime || !fields.get('endTime') ||
          !(files.media || additions.some(([key]) => key === 'media')))) {
        toast('Bài Shadowing cần tệp mẫu và mốc kết thúc sau mốc bắt đầu.', 'amber'); return;
      }
      if (publish && assignmentType === 'listening' && (!questions.length || questions.some(question => {
        const expected = keys[question.questionId]?.trim();
        return !question.content.trim() || !expected || !Number.isInteger(question.points) || question.points < 1 || question.points > 100 ||
          (question.options.length && !question.options.some(choice => choice.id === expected.toUpperCase()));
      }))) {
        toast('Hãy hoàn thành nội dung và đáp án hợp lệ cho từng câu.', 'amber'); return;
      }
      if (publish && !await confirm('Xuất bản bài tập?', 'Học sinh các lớp đã chọn sẽ nhận được bài khi đến giờ mở.', 'Xuất bản')) return;
      const buttons = [...form.querySelectorAll('button[type="submit"]')];
      buttons.forEach(button => { button.disabled = true; });
      const saved = [];
      try {
        for (const [key, file] of additions) {
          const storagePath = 'assignment-' + demo.id();
          await demo.saveFile(storagePath, file);
          saved.push(storagePath);
          files[key] = { fileName: file.name, fileSize: file.size, storagePath, fileRole: key === 'media' ? 'material' : key,
            fileType: key === 'media' ? (/\.(mp4|webm)$/i.test(file.name) ? 'video' : 'audio') : file.name.split('.').at(-1).toLowerCase() };
        }
        demo.change(data => {
          const latest = data.assignments.find(item => item.assignmentId === assignmentId);
          if (existing && (!latest || latest.status !== 'draft' || latest.updatedAt !== existing.updatedAt)) {
            throw new Error('Bản nháp đã thay đổi. Hãy tải lại trang.');
          }
          const item = { assignmentId, teacherId: user.uid, title, description: fields.get('description').trim(), type: assignmentType,
            status: publish ? 'published' : 'draft', maxAttempts, version: 1, lateSubmissionAllowed: fields.has('late'),
            startTime, endTime, files, createdAt: existing?.createdAt || Date.now(), updatedAt: Date.now(),
            questions: assignmentType === 'listening' ? questions : [] };
          if (latest) Object.assign(latest, item);
          else data.assignments.unshift(item);
          data.assignmentAnswerKeys[assignmentId] = assignmentType === 'listening' ? keys : {};
          data.assignmentTargets = data.assignmentTargets.filter(target => target.assignmentId !== assignmentId).concat(targets);
          if (publish) targets.forEach(target => {
            studentsFor(data, [target.classId]).forEach(member => demo.notify(data, member.studentId, 'Có bài tập mới',
              title, 'assignment', href('student-assignment-detail', { id: assignmentId, class: target.classId })));
          });
        });
        location.href = href('teacher-assignment-detail', { id: assignmentId });
      } catch (error) {
        await Promise.allSettled(saved.map(path => demo.removeFile(path)));
        toast(error.message || 'Không thể lưu bài tập.', 'red');
        buttons.forEach(button => { button.disabled = false; });
      }
    };
  }


  function submissions(user) {
    const state = demo.read();
    const groups = demo.teacherClasses(state, user.uid);
    const assignments = ownership(state, user);
    const main = render(intro('Theo dõi bài nộp', 'Lọc theo lớp và bài tập để kiểm tra ai đã nộp.') +
      '<section class="card pad"><div class="filters"><label>Lớp <select id="group">' + selectClass(groups, query.get('class'), 'Tất cả lớp') +
      '</select></label><label>Bài tập <select id="assignment">' + option('', 'Tất cả bài tập') +
      assignments.map(item => option(item.assignmentId, item.title, query.get('assignment'))).join('') +
      '</select></label><label>Trạng thái <select id="stage">' + ['Tất cả trạng thái', 'Đã nộp', 'Chưa nộp', 'Đang làm'].map((name, index) => option(String(index), name)).join('') +
      '</select></label></div><div id="results"></div></section>');
    function draw() {
      const rows = roster(state, user, main.querySelector('#group').value, main.querySelector('#assignment').value);
      const stage = main.querySelector('#stage').value;
      const rowsWithStatus = rows.filter(row => stage === '0' || (stage === '1' && row.latest?.submittedAt) ||
        (stage === '2' && !row.latest?.submittedAt) || (stage === '3' && row.results.some(result => result.status === 'in_progress')));
      pager(main.querySelector('#results'), rowsWithStatus, selected => selected.length ? table(['Học sinh', 'Bài tập', 'Lớp', 'Trạng thái', 'Điểm', 'Nộp lúc', 'Lượt nộp'], selected.map(row => [
        person(row.student), '<a href="' + escape(assignmentLink(row.assignment)) + '">' + escape(row.assignment.title) + '</a>',
        escape(groupName(state, row.target.classId)), row.latest ? status(row.latest.status) : badge('Chưa nộp'), score(row.latest), date(row.latest?.submittedAt),
        row.results.filter(result => result.submittedAt).map(result => link(resultLink(result), 'Lần ' + result.attemptNo, 'quiet', 'arrow')).join(' ') || '—',
      ])) : empty('Không có lượt giao phù hợp'));
    }
    main.querySelector('.filters').oninput = draw;
    draw();
  }

  function review(user) {
    const state = demo.read();
    const id = query.get('id');
    const classes = demo.teacherClasses(state, user.uid);
    const result = state.submissions.find(item => item.submissionId === id && item.submittedAt && classes.some(group => group.classId === item.classId));
    const assignment = ownership(state, user).find(item => item.assignmentId === result?.assignmentId);
    const isShadowing = ui.page === 'shadowing-results';
    if (!result || !assignment || (result.type === 'shadowing') !== isShadowing) {
      render(back('submissions.html', 'Theo dõi bài nộp') + empty('Không tìm thấy bài nộp trong lớp phụ trách'));
      return;
    }
    const student = state.users.find(item => item.uid === result.studentId);
    const questions = assignment.questions || [];
    const keys = { ...state.assignmentAnswerKeys[assignment.assignmentId] };
    const given = Object.fromEntries(result.answers.map(answer => [answer.questionId, answer]));
    let evaluated = result.answers;
    const maxScore = isShadowing ? 100 : (questions.reduce((total, question) => total + question.points, 0) || result.maxScore || 10);
    const main = render(back('submissions.html', 'Theo dõi bài nộp') + intro(assignment.title, (student?.fullName || 'Học sinh') + ' · ' +
      groupName(state, result.classId) + ' · Lần ' + result.attemptNo + ' · ' + date(result.submittedAt),
      status(result.status)) + '<div class="grid detail-columns"><section class="card pad stack">' +
      (isShadowing ? '<h2>Nghe bài Shadowing</h2><label>Bản thu học sinh <audio id="recording" controls></audio></label><label>Tệp mẫu ' +
        formatTime(assignment) + ' <' + (assignment.files?.media?.fileType === 'audio' ? 'audio' : 'video') + ' controls preload="metadata" id="reference"></' +
        (assignment.files?.media?.fileType === 'audio' ? 'audio' : 'video') + '></label><h2>Phân tích phát âm</h2>' +
        notice('Bản thu đã được lưu. Kết quả phân tích sẽ có khi kết nối dịch vụ AI.') +
        '<dl class="metadata"><dt>Độ chính xác</dt><dd>—</dd><dt>Độ trôi chảy</dt><dd>—</dd><dt>Độ đầy đủ</dt><dd>—</dd><dt>Từ phát âm sai hoặc bỏ sót</dt><dd>—</dd></dl>'
        : sectionTitle('Đối chiếu Listening', link(href('edit-assignment', { id: assignment.assignmentId }), 'Xem đề và nhập đáp án', 'quiet')) +
        (result.submissionId.startsWith('sample-') ? notice('Bài nộp mẫu chỉ có điểm tổng.') : '<div id="answer-review"></div>') +
        '<button class="button secondary" type="button" id="auto-grade"' + (!questions.length || result.submissionId.startsWith('sample-') || questions.some(question => !keys[question.questionId]) ? ' disabled' : '') + '>Tính điểm từ đáp án</button>') +
      '</section><aside class="card pad stack"><h2>Điểm và phản hồi</h2><form id="review-form" class="form-stack">' +
      '<label>Điểm trên ' + maxScore + ' <input name="score" type="number" min="0" max="' + maxScore + '" step="any" value="' + (result.score ?? '') + '"></label>' +
      '<label>Nhận xét <textarea name="feedback" rows="5" maxlength="1800">' + escape(result.feedback?.content) + '</textarea></label>' +
      '<button class="button primary full" type="submit">Lưu và trả kết quả ' + icon('arrow') + '</button></form>' +
      (result.gradeHistory?.length ? '<details><summary>Lịch sử chấm (' + result.gradeHistory.length + ')</summary><ul>' +
       result.gradeHistory.map(entry => '<li>' + date(entry.at) + ' · ' + (entry.score == null ? 'Chưa có điểm' : number(entry.score) + '/' + entry.maxScore) + '</li>').join('') +
       '</ul></details>' : '') + '</aside></div>');

    if (isShadowing) {
      media(main.querySelector('#recording'), result.audioPath);
      const reference = main.querySelector('#reference');
      media(reference, result.referenceAudioPath);
      reference.addEventListener('loadedmetadata', () => { reference.currentTime = result.startTime; });
      reference.addEventListener('timeupdate', () => {
        if (reference.currentTime >= result.endTime) reference.pause();
      });
    } else {
      const reviewTable = main.querySelector('#answer-review');
      function draw() {
        if (!reviewTable) return;
        const grades = Object.fromEntries(evaluated.map(answer => [answer.questionId, answer]));
        reviewTable.innerHTML = table(['Câu', 'Học sinh trả lời', 'Đáp án', 'Điểm'], questions.map(question => [
          'P' + question.part + ' · ' + question.order, escape(given[question.questionId]?.studentAnswer || '—'),
          escape(keys[question.questionId] || '—'), grades[question.questionId]?.pointsEarned ?? '—',
        ]));
      }
      draw();
      main.querySelector('#auto-grade').onclick = () => {
        evaluated = questions.map(question => {
          const studentAnswer = given[question.questionId]?.studentAnswer || '';
          const isCorrect = demo.normalize(studentAnswer) === demo.normalize(keys[question.questionId]);
          return { questionId: question.questionId, studentAnswer, isCorrect, pointsEarned: isCorrect ? question.points : 0 };
        });
        main.querySelector('[name="score"]').value = evaluated.reduce((total, answer) => total + answer.pointsEarned, 0);
        draw();
      };
    }

    main.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const content = fields.get('feedback').trim();
      const points = fields.get('score') === '' ? null : Number(fields.get('score'));
      if (points == null && !content) { toast('Hãy nhập điểm hoặc nhận xét.', 'amber'); return; }
      if (!await confirm('Trả kết quả cho học sinh?', 'Điểm và nhận xét sẽ xuất hiện trong lịch sử bài nộp.', 'Trả kết quả')) return;
      try {
        demo.change(data => {
          const latest = data.submissions.find(item => item.submissionId === id);
          if (!latest || latest.gradedAt !== result.gradedAt) throw new Error('Kết quả đã thay đổi. Hãy tải lại trang.');
          latest.gradeHistory ||= [];
          if (latest.gradedAt) latest.gradeHistory.push({ at: latest.gradedAt, score: latest.score, maxScore: latest.maxScore, feedback: latest.feedback });
          Object.assign(latest, { score: points, maxScore, status: 'returned', gradingStatus: 'completed', gradedAt: Date.now(),
            answers: evaluated, feedback: { teacherId: user.uid, content, updatedAt: Date.now() } });
          demo.notify(data, latest.studentId, 'Giáo viên đã trả kết quả', assignment.title, 'feedback', href('submission-detail', { id }));
        });
        review(user);
        toast('Đã trả kết quả.');
      } catch (error) { toast(error.message, 'red'); }
    };
  }

  function statistics(user) {
    const state = demo.read();
    const groups = demo.teacherClasses(state, user.uid);
    const main = render(intro('Thống kê', 'Tỷ lệ nộp và điểm trung bình theo lớp.',
      '<button type="button" class="button secondary" id="csv">' + icon('download') + ' Xuất báo cáo CSV</button>') +
      '<section class="card pad"><div class="filters"><label>Lớp <select id="group">' + selectClass(groups, query.get('class'), 'Tất cả lớp') + '</select></label></div>' +
      '<div id="stats"></div></section>');
    const chosen = () => {
      const group = main.querySelector('#group').value;
      return groups.filter(item => !group || group === item.classId);
    };
    const average = results => results.length ? number(results.reduce((total, result) => total + 10 * result.score / result.maxScore, 0) / results.length) + '/10' : '—';
    function summarise(group) {
      const rows = roster(state, user, group.classId);
      const completed = rows.filter(row => row.latest?.submittedAt).length;
      const scored = rows.map(row => row.latest).filter(result => result?.score != null && result.maxScore);
      return { group, total: rows.length, completed, percentage: rows.length ? Math.round(completed / rows.length * 100) : 0,
        listening: average(scored.filter(result => result.type === 'listening')), shadowing: average(scored.filter(result => result.type === 'shadowing')),
        scored: average(scored) };
    }

    function draw() {
      const data = chosen().map(summarise);
      const membership = new Map();
      for (const group of chosen()) {
        for (const row of roster(state, user, group.classId)) {
          const key = row.student.uid + '/' + row.target.classId;
          if (!membership.has(key)) membership.set(key, { student: row.student, classId: row.target.classId, pending: 0, improved: false });
          const entry = membership.get(key);
          if (!row.latest?.submittedAt && row.target.status === 'published') entry.pending++;
          const scores = row.results.filter(item => item.score != null && item.maxScore).sort((a, b) => a.attemptNo - b.attemptNo);
          if (scores.length > 1 && scores.at(-1).score / scores.at(-1).maxScore > scores[0].score / scores[0].maxScore) entry.improved = true;
        }
      }
      const tracked = [...membership.values()].filter(item => item.pending || item.improved);
      main.querySelector('#stats').innerHTML = (data.length ? table(['Lớp', 'Đã nộp', 'Tỷ lệ hoàn thành', 'Điểm TB', 'Listening', 'Shadowing'], data.map(item => [
        escape(item.group.className), item.completed + '/' + item.total,
        '<div class="cell-progress">' + progress(item.completed, item.total, 'Tỷ lệ hoàn thành') + '<strong>' + item.percentage + '%</strong></div>',
        item.scored, item.listening, item.shadowing,
      ])) : empty('Chưa có dữ liệu thống kê')) + '<section class="spaced stack"><h2>Theo dõi học sinh</h2>' +
        (tracked.length ? table(['Học sinh', 'Lớp', 'Lượt chưa nộp', 'Tiến bộ qua các lần làm'], tracked.map(item => [
          person(item.student), escape(groupName(state, item.classId)), item.pending, item.improved ? badge('Có tiến bộ', 'green') : '—',
        ])) : empty('Chưa có lượt cần theo dõi')) + '</section>';
    }

    main.querySelector('#group').onchange = draw;
    main.querySelector('#csv').onclick = () => {
      const rows = [['Lớp', 'Đã nộp', 'Lượt giao', 'Tỷ lệ hoàn thành', 'Điểm TB', 'Listening', 'Shadowing'],
        ...chosen().map(summarise).map(item => [item.group.className, item.completed, item.total, item.percentage + '%', item.scored, item.listening, item.shadowing])];
      const csv = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'echo-thong-ke-lop.csv';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Đã tạo báo cáo CSV.');
    };
    draw();
  }

  ui.start({
    'teacher-dashboard': dashboard, classes, 'class-detail': classDetail, students, 'teacher-assignments': assignmentList,
    'create-assignment': editor, 'edit-assignment': editor, 'teacher-assignment-detail': assignmentDetail,
    submissions, grading: review, 'shadowing-results': review, statistics, 'teacher-leaderboard': leaderboard,
  });
})();

