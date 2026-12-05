'use strict';

(() => {
  const { escape, icon, href, link, badge, status, kind, groupName, date, shortDate, number, clock, score, initials, notice,
    empty, intro, back, typeIcon, sectionTitle, progress, stat, table, option, render, toast, confirm, pager, canvasArt,
    leaderboard, media, formatTime, query } = ui;
  const url = (assignment, target, page = 'student-assignment-detail') => href(page, { id: assignment.assignmentId, class: target.classId });

  function current(user) {
    const state = demo.read();
    const item = demo.studentTargets(state, user.uid).find(({ assignment, target }) =>
      assignment.assignmentId === query.get('id') && target.classId === query.get('class'));
    if (!item) {
      render(back('student-assignments.html', 'Bài tập của tôi') + empty('Bài tập không có trong lớp của bạn'));
      return null;
    }
    const { assignment, target } = item;
    const attempts = demo.attempts(state, user.uid, assignment.assignmentId, target.classId);
    const allAttempts = demo.attempts(state, user.uid, assignment.assignmentId);
    return { ...item, state, attempts, allAttempts, blocked: demo.availability(assignment, target, allAttempts) };
  }

  function stage(assignment, target, attempts) {
    if (attempts.some(item => item.status === 'in_progress') && !demo.availability(assignment, target, attempts)) return 'in_progress';
    const last = attempts.filter(item => item.submittedAt).at(-1);
    if (last) return last.status;
    if (target.startAt > Date.now()) return 'upcoming';
    if (target.deadline && target.deadline < Date.now()) return 'expired';
    return assignment.status === 'closed' || target.status === 'closed' ? 'closed' : 'new';
  }

  function card(state, user, { assignment, target }) {
    const attempts = demo.attempts(state, user.uid, assignment.assignmentId, target.classId);
    const details = assignment.type === 'listening' ? (assignment.questions || []).length + ' câu hỏi' : formatTime(assignment);
    const path = url(assignment, target);
    return '<article class="card assignment-card"><div class="assignment-card-top">' + typeIcon(assignment.type) + status(stage(assignment, target, attempts)) +
      '</div><div class="assignment-copy"><span class="type-label">' + kind(assignment.type) + '</span><h3><a href="' + escape(path) + '">' + escape(assignment.title) +
      '</a></h3><p>' + escape(assignment.description || '') + '</p></div><div class="assignment-card-foot"><span>' + icon('calendar') +
      (target.deadline ? 'Hạn ' + shortDate(target.deadline) : 'Không có hạn nộp') + '</span><span>' + escape(details) +
      '</span><a class="icon-button card-arrow" href="' + escape(path) + '" aria-label="Mở ' + escape(assignment.title) + '">' + icon('arrow') +
      '</a></div></article>';
  }

  function dashboard(user) {
    const state = demo.read();
    const items = demo.studentTargets(state, user.uid);
    const previous = state.submissions.filter(item => item.studentId === user.uid && item.submittedAt);
    const completed = new Set(previous.map(item => item.assignmentId + '/' + item.classId));
    const completeCount = items.filter(({ assignment, target }) => completed.has(assignment.assignmentId + '/' + target.classId)).length;
    const scored = previous.filter(item => item.score != null && item.maxScore);
    const average = scored.length ? number(scored.reduce((sum, item) => sum + 10 * item.score / item.maxScore, 0) / scored.length) + '/10' : '—';
    const classes = demo.studentClasses(state, user.uid);
    const next = items.find(({ assignment, target }) => !demo.availability(assignment, target, demo.attempts(state, user.uid, assignment.assignmentId)) && !completed.has(assignment.assignmentId + '/' + target.classId));
    const leaders = classes.length ? demo.rankings(state, classes[0].classId).slice(0, 3) : [];
    render('<section class="dashboard-hero card"><div><p class="hero-meta">' + icon('wave') + ' ' + escape(classes.map(item => item.className).join(' · ') || 'Lớp của bạn') +
      '</p><h1>Chào ' + escape(user.nickname) + '!</h1><p>Hôm nay bạn muốn luyện nghe hay luyện nói?</p>' +
      link(next ? url(next.assignment, next.target) : 'student-assignments.html', next ? 'Bắt đầu luyện tập' : 'Xem bài tập', 'primary', 'arrow') +
      '</div>' + canvasArt() + '</section><section class="grid four metrics" aria-label="Tổng quan học tập">' +
      stat('Bài được giao', items.length, 'book') + stat('Cần hoàn thành', items.length - completeCount, 'clock', 'amber') +
      stat('Đã nộp', completeCount, 'check', 'green') + stat('Điểm trung bình', average, 'chart', 'lavender') + '</section>' +
      '<div class="dashboard-columns"><section>' + sectionTitle('Bài tập mới nhất', link('student-assignments.html', 'Tất cả bài tập', 'quiet', 'arrow')) +
      (items.length ? '<div class="grid two assignment-grid">' + items.slice(0, 4).map(item => card(state, user, item)).join('') + '</div>' : empty('Bạn chưa có bài tập')) +
      '</section><aside><section class="card pad leader-panel">' + sectionTitle('Thành tích lớp', '<span class="stat-icon amber">' + icon('trophy') + '</span>') +
      (leaders.length ? '<ol class="mini-list">' + leaders.map((item, index) =>
        '<li><span class="rank rank-' + (index + 1) + '">' + (index + 1) + '</span><span class="avatar">' + initials(item.nickname) +
        '</span><strong>' + escape(item.nickname) + '</strong><span class="mini-score">' + number(item.totalScore) + '</span></li>').join('') + '</ol>' :
        '<p class="muted">Chưa có điểm trong lớp.</p>') + link('student-leaderboard.html', 'Xem bảng thành tích', 'secondary full', 'arrow') +
      '</section><section class="card pad dashboard-progress">' + sectionTitle('Tiến độ của bạn') +
      '<p><strong>' + completeCount + '/' + items.length + '</strong> bài đã nộp</p>' + progress(completeCount, items.length, 'Tiến độ hoàn thành bài') + '</section></aside></div>');
  }

  function assignments(user) {
    const state = demo.read();
    const items = demo.studentTargets(state, user.uid);
    const main = render(intro('Bài tập của tôi', 'Tìm bài Listening và Shadowing được giao cho lớp của bạn.') +
      '<div class="filters card pad"><label>Tìm bài tập <input type="search" id="search" placeholder="Nhập tên bài"></label>' +
      '<label>Loại bài <select id="type">' + option('', 'Tất cả loại') + option('listening', 'Listening') + option('shadowing', 'Shadowing') +
      '</select></label><label>Trạng thái <select id="stage">' + option('', 'Tất cả trạng thái') +
      ['new', 'in_progress', 'submitted', 'graded', 'returned', 'expired', 'upcoming', 'closed'].map(value => option(value, ui.statuses[value][0])).join('') + '</select></label></div><div id="items"></div>');
    function filter() {
      const term = main.querySelector('#search').value.trim().toLowerCase();
      const type = main.querySelector('#type').value;
      const selected = main.querySelector('#stage').value;
      const filtered = items.filter(({ assignment, target }) => assignment.title.toLowerCase().includes(term) && (!type || assignment.type === type) &&
        (!selected || stage(assignment, target, demo.attempts(state, user.uid, assignment.assignmentId, target.classId)) === selected));
      pager(main.querySelector('#items'), filtered, rows => rows.length
        ? '<div class="grid two assignment-grid">' + rows.map(item => card(state, user, item)).join('') + '</div>'
        : empty('Không có bài tập phù hợp', 'Thử đổi từ khóa hoặc bộ lọc.'), 6);
    }
    main.querySelector('.filters').oninput = filter;
    filter();
  }

  async function details(user) {
    const item = current(user);
    if (!item) return;
    const { assignment, target, state, attempts, allAttempts, blocked } = item;
    const last = attempts.filter(attempt => attempt.submittedAt).at(-1);
    const count = allAttempts.filter(attempt => attempt.submittedAt).length;
    const main = render(back('student-assignments.html', 'Bài tập của tôi') + intro(assignment.title, assignment.description || '') +
      '<div class="grid detail-columns"><section class="card pad stack"><div class="feature">' + typeIcon(assignment.type) +
      '<div><h2>' + kind(assignment.type) + '</h2><p>' + escape(groupName(state, target.classId)) + '</p></div></div>' +
      (assignment.type === 'listening' ? '<p>' + (assignment.questions || []).length + ' câu hỏi.</p>' :
        '<p>Luyện nhắc lại đoạn ' + formatTime(assignment) + '. Nghe mẫu, thu âm và phát lại trước khi nộp.</p>') +
      '<div class="actions">' + (blocked ? '' : link(url(assignment, target, assignment.type), attempts.some(attempt => attempt.status === 'in_progress') ? 'Tiếp tục làm bài' : (last ? 'Làm lại' : 'Bắt đầu'), 'primary', 'arrow')) +
      (last ? link(href('submission-detail', { id: last.submissionId }), 'Xem bài đã nộp', 'secondary') : '') + '</div>' +
      (blocked ? notice(blocked, 'amber') : '') + '</section><aside class="card pad stack"><h2>Thông tin bài tập</h2>' +
      '<dl class="metadata"><dt>Trạng thái</dt><dd>' + status(stage(assignment, target, attempts)) +
      '</dd><dt>Mở bài</dt><dd>' + date(target.startAt) + '</dd><dt>Hạn nộp</dt><dd>' + date(target.deadline) +
      '</dd><dt>Số lần đã nộp</dt><dd>' + count + '/' + target.maxAttempts + '</dd></dl><div id="material"></div></aside></div>');
    const file = assignment.files?.question;
    if (file || assignment.template) {
      const fileUrl = await demo.openFile(file?.storagePath || worksheet.worksheetPath).catch(() => '');
      if (fileUrl) main.querySelector('#material').innerHTML = '<a class="text-link" href="' + escape(fileUrl) + '" download="' + escape(file?.fileName || 'Leadership_Worksheet.docx') + '">' + icon('download') + ' Tải đề bài</a>';
    }
  }


  function listening(user) {
    const item = current(user);
    if (!item) return;
    const { assignment, target, blocked } = item;
    const questions = assignment.questions || [];
    if (assignment.type !== 'listening' || blocked || !questions.length) {
      render(back(url(assignment, target), 'Chi tiết bài tập') + empty(blocked || 'Bài Listening chưa có câu hỏi'));
      return;
    }
    const result = demo.change(state => demo.draft(state, user, assignment, target));
    const given = Object.fromEntries(result.answers.map(answer => [answer.questionId, answer.studentAnswer]));
    const labels = ['', 'Vocabulary matching', 'Idioms in context', 'Listening gap filling'];
    const instructions = ['', 'Ghép 10 từ với định nghĩa A–J.', 'Dùng mỗi thành ngữ một lần. Đổi dạng từ nếu cần.', 'Nghe bài phát biểu và điền tối đa 5 từ vào mỗi chỗ trống.'];
    const parts = [1, 2, 3].filter(part => questions.some(question => question.part === part));
    let active = parts[0];

    function field(question, inline = false) {
      const id = escape(question.questionId);
      if (question.options?.length) {
        return '<select id="answer-' + id + '" data-answer="' + id + '" aria-label="Câu ' + question.order + '">' +
          option('', 'Chọn đáp án', '') + question.options.map(choice => option(choice.id, choice.id + '. ' + choice.text, given[question.questionId])).join('') + '</select>';
      }
      return '<input id="answer-' + id + '" data-answer="' + id + '" value="' + escape(given[question.questionId]) +
        '" aria-label="Chỗ trống ' + question.order + '" maxlength="240" autocomplete="off" ' +
        (inline ? 'class="inline-answer" placeholder="' + question.order + '"' : 'placeholder="Nhập câu trả lời"') + '>';
    }

    function partContent(part) {
      const subset = questions.filter(question => question.part === part);
      if (assignment.template && part === 3) {
        return '<div class="transcript" lang="en">' + worksheet.transcript.map(paragraph => '<p>' + escape(paragraph).replace(/\[\[(\d+)\]\]/g,
          (_, index) => '<span class="blank"><span aria-hidden="true">' + index + '</span>' + field(subset.find(question => question.order === Number(index)), true) + '</span>') + '</p>').join('') + '</div>';
      }
      const bank = assignment.template && part === 2 ? '<ul class="word-bank" lang="en">' + worksheet.bank.map(word => '<li>' + escape(word) + '</li>').join('') + '</ul>' : '';
      const definitions = assignment.template && part === 1 ? '<details class="definitions"><summary>Xem định nghĩa A–J</summary><dl>' +
        subset[0].options.map(choice => '<dt>' + choice.id + '</dt><dd>' + escape(choice.text) + '</dd>').join('') + '</dl></details>' : '';
      return definitions + bank + '<ol class="questions" lang="en">' + subset.map(question =>
        '<li><span class="question-number">' + question.order + '</span><div><label for="answer-' + escape(question.questionId) + '">' +
        escape(question.content).replace('[[blank]]', '________') + '</label>' + field(question) + '</div></li>').join('') + '</ol>';
    }

    const main = render(back(url(assignment, target), 'Chi tiết bài tập') + intro(assignment.title, 'Listening · Lần làm ' + result.attemptNo) +
      '<div class="learning-layout"><section class="card pad"><div class="tabs" aria-label="Các phần Listening">' +
      parts.map(part => '<button class="tab" type="button" data-part="' + part + '">Part ' + part + '</button>').join('') + '</div>' +
      parts.map(part => '<section data-panel="' + part + '" hidden><h2>' + (assignment.template ? labels[part] : 'Part ' + part) + '</h2>' +
        (assignment.template ? '<p class="muted">' + instructions[part] + '</p>' : '') +
        (part === (parts.includes(3) ? 3 : parts[0]) && (assignment.template || assignment.files?.media) ?
          '<div class="media-box"><' + (assignment.files?.media?.fileType === 'audio' ? 'audio' : 'video') + ' id="listening-media" controls preload="metadata" playsinline aria-label="Tệp bài nghe"></' + (assignment.files?.media?.fileType === 'audio' ? 'audio' : 'video') + '></div>' : '') +
        partContent(part) + '</section>').join('') +
      '<div class="split part-actions"><button class="button secondary" type="button" data-move="-1">' + icon('back') + ' Phần trước</button><button class="button secondary" type="button" data-move="1">Phần tiếp ' + icon('arrow') + '</button></div></section>' +
      '<aside class="card pad stack learn-aside"><h2>Tiến độ bài làm</h2><p id="count" aria-live="polite"></p>' + progress(0, questions.length, 'Số câu đã trả lời') +
      '<div class="question-map">' + parts.map(part => '<section><h3>Part ' + part + '</h3><div>' + questions.filter(question => question.part === part).map(question =>
        '<button type="button" data-jump="' + escape(question.questionId) + '" aria-label="Phần ' + part + ', câu ' + question.order + '">' + question.order + '</button>').join('') + '</div></section>').join('') + '</div>' +
      '<p class="muted" id="save-state" role="status">Câu trả lời được lưu trên trình duyệt.</p><button class="button primary full" id="submit" type="button">Nộp Listening ' + icon('arrow') + '</button></aside></div>');
    const player = main.querySelector('#listening-media');
    if (player) media(player, assignment.files?.media?.storagePath || worksheet.videoPath);

    function show(part) {
      active = part;
      main.querySelectorAll('[data-part]').forEach(button => {
        const selected = Number(button.dataset.part) === part;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      main.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = Number(panel.dataset.panel) !== part; });
      if (player?.closest('[data-panel]')?.hidden) player.pause();
      main.querySelector('[data-move="-1"]').disabled = part === parts[0];
      main.querySelector('[data-move="1"]').disabled = part === parts.at(-1);
    }

    function update() {
      const answered = Object.values(given).filter(value => value.trim()).length;
      main.querySelector('#count').textContent = answered + '/' + questions.length + ' câu đã trả lời';
      main.querySelector('progress').value = answered;
      main.querySelectorAll('[data-jump]').forEach(button => {
        const done = Boolean(given[button.dataset.jump]?.trim());
        button.classList.toggle('done', done);
        button.title = done ? 'Đã trả lời' : 'Chưa trả lời';
      });
      return answered;
    }
    const answers = () => Object.entries(given).map(([questionId, studentAnswer]) => ({ questionId, studentAnswer }));
    main.addEventListener('input', event => {
      const id = event.target.dataset.answer;
      if (!id) return;
      given[id] = event.target.value;
      try {
        demo.change(state => {
          const latest = state.submissions.find(attempt => attempt.submissionId === result.submissionId);
          if (!latest || latest.status !== 'in_progress') throw new Error('Bài này đã được nộp.');
          latest.answers = answers();
        });
        main.querySelector('#save-state').textContent = 'Đã lưu câu trả lời.';
      } catch (error) {
        main.querySelector('#save-state').textContent = 'Lưu thất bại. ' + error.message;
      }
      update();
    });
    main.querySelectorAll('[data-part]').forEach(button => { button.onclick = () => show(Number(button.dataset.part)); });
    main.querySelectorAll('[data-move]').forEach(button => {
      button.onclick = () => { show(parts[parts.indexOf(active) + Number(button.dataset.move)]); main.querySelector('.tabs').scrollIntoView(); };
    });
    main.querySelectorAll('[data-jump]').forEach(button => {
      button.onclick = () => {
        const question = questions.find(question => question.questionId === button.dataset.jump);
        show(question.part);
        document.getElementById('answer-' + question.questionId).focus();
      };
    });
    main.querySelector('#submit').onclick = async () => {
      const answered = update();
      if (questions.some(question => question.isRequired && !given[question.questionId]?.trim())) {
        toast('Hãy trả lời các câu bắt buộc.', 'amber');
        return;
      }
      const tooLong = assignment.template && questions.find(question =>
        question.part === 3 && (given[question.questionId] || '').trim().split(/\s+/).length > 5);
      if (tooLong) {
        show(3);
        document.getElementById('answer-' + tooLong.questionId).focus();
        toast('Part 3, câu ' + tooLong.order + ' chỉ cho phép tối đa 5 từ.', 'amber');
        return;
      }
      if (!await confirm('Nộp bài Listening?', 'Bạn đã trả lời ' + answered + '/' + questions.length + ' câu. Sau khi nộp, lượt làm này sẽ được khóa.', 'Nộp bài')) return;
      try {
        demo.change(state => {
          const latest = state.submissions.find(attempt => attempt.submissionId === result.submissionId);
          demo.submit(state, latest, assignment, target);
          latest.answers = answers();
        });
        location.href = href('submission-detail', { id: result.submissionId });
      } catch (error) { toast(error.message, 'red'); }
    };
    show(active);
    update();
  }

  function shadowing(user) {
    const item = current(user);
    if (!item) return;
    const { assignment, target, blocked } = item;
    if (assignment.type !== 'shadowing' || blocked) {
      render(back(url(assignment, target), 'Chi tiết bài tập') + empty(blocked || 'Bài tập này không phải Shadowing'));
      return;
    }
    const result = demo.change(state => demo.draft(state, user, assignment, target));
    const referenceAudioPath = assignment.files?.media?.storagePath || worksheet.videoPath;
    const tag = assignment.files?.media?.fileType === 'audio' ? 'audio' : 'video';
    const main = render(back(url(assignment, target), 'Chi tiết bài tập') +
      intro(assignment.title, 'Shadowing · Lần làm ' + result.attemptNo) + '<div class="grid two studio">' +
      '<section class="card pad stack"><div class="feature">' + typeIcon('listening') + '<div><h2>Nghe đoạn mẫu</h2><p>' + formatTime(assignment) + ' · ' +
      clock(assignment.endTime - assignment.startTime) + '</p></div></div><' + tag + ' controls preload="metadata" playsinline id="reference" aria-label="Đoạn mẫu Shadowing"></' + tag + '>' +
      '<div class="actions"><button type="button" class="button secondary" id="play-clip">' + icon('play') + ' Phát đoạn mẫu</button></div>' +
      '<p class="muted">Nghe trước, sau đó nhắc lại theo tốc độ và ngữ điệu của người nói.</p></section>' +
      '<section class="card pad stack"><div class="feature">' + typeIcon('shadowing') + '<div><h2>Thu âm giọng đọc</h2><p>Nghe lại trước khi nộp</p></div></div>' +
      '<div class="recorder"><span class="record-time" id="record-time">00:00</span><button type="button" class="record-button" id="record" aria-label="Bắt đầu ghi âm">' + icon('mic') + '</button>' +
      '<p id="record-status" role="status">Sẵn sàng ghi âm</p></div><audio id="recording" controls hidden aria-label="Bản ghi âm của bạn"></audio>' +
      '<button type="button" class="button primary" id="upload" disabled>Nộp bản ghi âm ' + icon('arrow') + '</button>' +
      notice('Phản hồi phát âm sẽ có khi kết nối dịch vụ AI.') + '</section></div>');
    const reference = main.querySelector('#reference');
    const play = main.querySelector('#play-clip');
    media(reference, referenceAudioPath);
    reference.addEventListener('loadedmetadata', () => {
      if (reference.duration < assignment.endTime) {
        play.disabled = true;
        toast('Tệp mẫu ngắn hơn mốc kết thúc đã đặt.', 'amber');
        return;
      }
      reference.currentTime = assignment.startTime;
    });
    reference.addEventListener('seeking', () => {
      if (reference.duration < assignment.endTime) return;
      if (reference.currentTime < assignment.startTime - 0.1) reference.currentTime = assignment.startTime;
      if (reference.currentTime > assignment.endTime) reference.currentTime = assignment.endTime;
    });
    reference.addEventListener('timeupdate', () => {
      if (reference.currentTime >= assignment.endTime) {
        reference.pause();
        if (reference.currentTime > assignment.endTime + 0.1) reference.currentTime = assignment.endTime;
      }
    });
    reference.addEventListener('play', () => {
      if (reference.currentTime >= assignment.endTime) reference.currentTime = assignment.startTime;
    });
    play.onclick = async () => {
      try { reference.currentTime = assignment.startTime; await reference.play(); }
      catch { toast('Chưa phát được tệp mẫu. Kiểm tra tệp rồi thử lại.', 'amber'); }
    };
    const record = main.querySelector('#record');
    const upload = main.querySelector('#upload');
    const playback = main.querySelector('#recording');
    const label = main.querySelector('#record-status');
    const time = main.querySelector('#record-time');
    let recorder, stream, started, duration, timer, blob, previewUrl;
    record.onclick = async () => {
      if (recorder?.state === 'recording') {
        record.disabled = true;
        recorder.stop();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        label.textContent = 'Hãy mở trang qua localhost hoặc HTTPS để cấp quyền microphone.';
        return;
      }
      record.disabled = true;
      upload.disabled = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recorder = new MediaRecorder(stream);
        const chunks = [];
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onstop = () => {
          clearInterval(timer);
          stream.getTracks().forEach(track => track.stop());
          duration = Math.max(0.1, (Date.now() - started) / 1000);
          blob = new Blob(chunks, { type: recorder.mimeType });
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          playback.hidden = !blob.size;
          if (blob.size) {
            previewUrl = URL.createObjectURL(blob);
            playback.src = previewUrl;
          }
          label.textContent = blob.size ? 'Đã thu âm. Bạn có thể nghe lại hoặc thu lại.' : 'Bản thu trống. Hãy thử lại.';
          time.textContent = clock(duration);
          record.setAttribute('aria-label', 'Ghi âm lại');
          record.classList.remove('recording');
          record.disabled = false;
          upload.disabled = !blob.size;
        };
        recorder.onerror = () => toast('Đã có lỗi khi ghi âm.', 'red');
        reference.pause();
        playback.pause();
        recorder.start();
        started = Date.now();
        time.textContent = '00:00';
        record.classList.add('recording');
        record.setAttribute('aria-label', 'Dừng ghi âm');
        label.textContent = 'Đang ghi âm. Nhấn lại để dừng.';
        record.disabled = false;
        timer = setInterval(() => {
          time.textContent = clock((Date.now() - started) / 1000);
          if (Date.now() - started >= 300_000 && recorder.state === 'recording') recorder.stop();
        }, 250);
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        label.textContent = 'Không mở được microphone. Hãy kiểm tra quyền truy cập của trình duyệt.';
        upload.disabled = !blob?.size;
        record.disabled = false;
      }
    };
    addEventListener('pagehide', () => stream?.getTracks().forEach(track => track.stop()), { once: true });
    upload.onclick = async () => {
      if (!blob?.size || !await confirm('Nộp bản ghi âm?', 'Bản thu sẽ được lưu vào lượt làm này trên trình duyệt.', 'Nộp Shadowing')) return;
      upload.disabled = true;
      record.disabled = true;
      label.textContent = 'Đang lưu bản ghi âm…';
      const audioPath = 'recording-' + demo.id();
      try {
        await demo.saveFile(audioPath, blob);
        demo.change(state => {
          const latest = state.submissions.find(attempt => attempt.submissionId === result.submissionId);
          demo.submit(state, latest, assignment, target);
          Object.assign(latest, { audioPath, referenceAudioPath, duration, startTime: assignment.startTime, endTime: assignment.endTime, assessmentStatus: 'pending' });
        });
        location.href = href('submission-detail', { id: result.submissionId });
      } catch (error) {
        await demo.removeFile(audioPath).catch(() => {});
        label.textContent = 'Không thể lưu bản ghi âm.';
        toast(error.message || 'Hãy thử lại.', 'red');
        upload.disabled = false;
        record.disabled = false;
      }
    };
  }


  function history(user) {
    const state = demo.read();
    const results = state.submissions.filter(result => result.studentId === user.uid && result.submittedAt).sort((a, b) => b.submittedAt - a.submittedAt);
    const main = render(intro('Lịch sử bài nộp', 'Xem các lượt làm bài, điểm và phản hồi của bạn.') + '<section class="card pad" id="history"></section>');
    pager(main.querySelector('#history'), results, rows => rows.length
      ? table(['Bài tập', 'Lần làm', 'Nộp lúc', 'Trạng thái', 'Điểm', ''], rows.map(result => [
        '<strong>' + escape(state.assignments.find(item => item.assignmentId === result.assignmentId)?.title) + '</strong><small class="block">' + kind(result.type) + '</small>',
        result.attemptNo, date(result.submittedAt), status(result.status), score(result),
        link(href('submission-detail', { id: result.submissionId }), 'Xem bài', 'quiet', 'arrow'),
      ])) : empty('Bạn chưa nộp bài nào', 'Bài đã nộp sẽ xuất hiện tại đây.', link('student-assignments.html', 'Xem bài tập', 'secondary')));
  }

  function submission(user) {
    const state = demo.read();
    const result = state.submissions.find(item => item.submissionId === query.get('id') && item.studentId === user.uid && item.submittedAt);
    if (!result) { render(back('submission-history.html', 'Lịch sử bài nộp') + empty('Không tìm thấy bài nộp của bạn')); return; }
    const assignment = state.assignments.find(item => item.assignmentId === result.assignmentId);
    const questions = assignment?.questions || [];
    const answers = Object.fromEntries(result.answers.map(answer => [answer.questionId, answer]));
    const main = render(back('submission-history.html', 'Lịch sử bài nộp') +
      intro(assignment?.title || 'Chi tiết bài nộp', kind(result.type) + ' · Lần làm ' + result.attemptNo + ' · ' + date(result.submittedAt), status(result.status)) +
      '<div class="grid detail-columns"><section class="card pad stack">' +
      (result.type === 'shadowing'
        ? '<h2>Bản ghi âm của bạn</h2><audio controls id="saved-recording" aria-label="Nghe lại bản thu"></audio><h2>Đánh giá phát âm</h2>' +
          notice('Đã lưu bản ghi âm. Phân tích phát âm sẽ khả dụng khi kết nối dịch vụ AI.')
        : '<h2>Câu trả lời của bạn</h2>' + (questions.length && !result.submissionId.startsWith('sample-') ? table(['Phần', 'Câu', 'Câu trả lời', 'Điểm'], questions.map(question => [
          'Part ' + question.part, question.order, escape(answers[question.questionId]?.studentAnswer || '—'), answers[question.questionId]?.pointsEarned ?? '—',
        ])) : empty('Chưa có chi tiết câu trả lời'))) +
      '</section><aside class="card pad stack"><h2>Kết quả</h2><div class="result-score">' + score(result) + '</div>' +
      '<p class="muted">' + (result.score == null ? 'Chưa có điểm' : 'Điểm bài làm') + '</p><h3>Nhận xét của giáo viên</h3><p>' +
      escape(result.feedback?.content || 'Chưa có nhận xét.') + '</p></aside></div>');
    const audio = main.querySelector('#saved-recording');
    if (audio) media(audio, result.audioPath);
  }

  function profile(user) {
    const state = demo.read();
    const main = render(intro('Hồ sơ cá nhân', 'Quản lý thông tin hiển thị của bạn.') + '<section class="card pad profile-card stack">' +
      '<div class="feature"><span class="avatar profile-avatar">' + initials(user.nickname) + '</span><div><h2>' + escape(user.nickname) + '</h2><p>' +
      escape(demo.studentClasses(state, user.uid).map(group => group.className).join(', ') || 'Chưa chọn lớp') + '</p></div></div>' +
      '<form id="profile-form" class="form-stack"><div class="grid two"><label>Họ và tên <input name="fullName" value="' + escape(user.fullName) + '" required maxlength="80"></label>' +
      '<label>Nickname <input name="nickname" value="' + escape(user.nickname) + '" required maxlength="24"></label></div>' +
      '<label>Email <input type="email" value="' + escape(user.email) + '" readonly></label><label>Ảnh đại diện <input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"></label>' +
      '<div class="actions"><button class="button primary" type="submit">Lưu hồ sơ</button><button type="button" class="button secondary" id="password">Đổi mật khẩu</button></div></form></section>');
    const avatar = main.querySelector('.profile-avatar');
    if (user.avatarUrl) demo.openFile(user.avatarUrl).then(fileUrl => { avatar.innerHTML = '<img src="' + escape(fileUrl) + '" alt="Ảnh đại diện">'; }).catch(() => {});
    main.querySelector('#password').onclick = () => toast('Đổi mật khẩu sẽ khả dụng khi kết nối xác thực.', 'amber');
    main.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = new FormData(form);
      const fullName = fields.get('fullName').trim();
      const nickname = fields.get('nickname').trim();
      const avatarFile = fields.get('avatar');
      if (!fullName || !nickname) { toast('Hãy điền tên thật và nickname.', 'amber'); return; }
      if (avatarFile.size > 4_000_000 || (avatarFile.size && !['image/png', 'image/jpeg', 'image/webp'].includes(avatarFile.type))) {
        toast('Chọn ảnh PNG, JPG hoặc WebP tối đa 4 MB.', 'amber'); return;
      }
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      let avatarUrl = user.avatarUrl;
      try {
        if (avatarFile.size) {
          avatarUrl = 'avatar-' + demo.id();
          await demo.saveFile(avatarUrl, avatarFile);
        }
        demo.change(data => Object.assign(data.users.find(item => item.uid === user.uid), { fullName, nickname, avatarUrl, updatedAt: Date.now() }));
        if (avatarFile.size && user.avatarUrl) await demo.removeFile(user.avatarUrl).catch(() => {});
        const updated = demo.session();
        document.querySelector('.profile-label strong').textContent = updated.nickname;
        document.querySelector('.top-profile .avatar').textContent = initials(updated.nickname);
        profile(updated);
        toast('Đã lưu hồ sơ.');
      } catch (error) {
        if (avatarUrl && avatarUrl !== user.avatarUrl) await demo.removeFile(avatarUrl).catch(() => {});
        toast(error.message || 'Không thể lưu hồ sơ.', 'red');
        button.disabled = false;
      }
    };
  }

  function notifications(user) {
    const items = demo.read().notifications.filter(item => item.userId === user.uid).sort((a, b) => b.createdAt - a.createdAt);
    const main = render(intro('Thông báo', 'Bài tập mới, lượt nộp và phản hồi của giáo viên.',
      items.some(item => !item.isRead) ? '<button type="button" class="button secondary" id="read-all">Đánh dấu tất cả đã đọc</button>' : '') +
      '<section class="card pad" id="notices"></section>');
    pager(main.querySelector('#notices'), items, rows => rows.length ? '<ul class="notification-list">' + rows.map(item =>
      '<li><span class="stat-icon ' + (item.isRead ? 'muted' : 'blue') + '">' + icon('bell') + '</span><div><a data-notification="' +
      escape(item.notificationId) + '" href="' + escape(item.href || 'student-assignments.html') + '"><strong>' + escape(item.title) + '</strong></a><p>' +
      escape(item.content) + '</p><small>' + date(item.createdAt) + '</small></div>' + (item.isRead ? '' : badge('Mới', 'blue')) + '</li>').join('') + '</ul>' :
      empty('Chưa có thông báo'));
    function mark(id) {
      demo.change(state => state.notifications.forEach(item => {
        if (item.userId === user.uid && (!id || item.notificationId === id)) item.isRead = true;
      }));
    }
    main.querySelector('#read-all')?.addEventListener('click', () => {
      mark();
      document.querySelector('.bell i')?.remove();
      notifications(user);
      toast('Đã đánh dấu thông báo là đã đọc.');
    });
    main.querySelector('#notices').addEventListener('click', event => {
      const entry = event.target.closest('[data-notification]');
      if (entry) mark(entry.dataset.notification);
    });
  }

  ui.start({
    'student-dashboard': dashboard, 'student-assignments': assignments, 'student-assignment-detail': details,
    listening, shadowing, 'submission-history': history, 'submission-detail': submission,
    'student-leaderboard': leaderboard, profile, notifications,
  });
})();

