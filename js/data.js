'use strict';

const demo = (() => {
  const key = 'echo-english-demo-v1';
  const teacherId = 'teacher-demo';
  const defaultStudentId = 'student-demo';
  const now = Date.now();
  const day = 86_400_000;
  const sampleTitle = 'Leadership, Resilience & Personal Growth';
  const classes = ['Thứ 2', 'Thứ 3', 'Thứ 4 – Chủ nhật', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Thứ 7 2h30', 'Chủ nhật']
    .map((className, index) => ({ classId: 'class-' + (index + 1), className, status: 'active' }));
  const users = [
    { uid: teacherId, fullName: 'Giáo viên mẫu', nickname: 'Giáo viên', email: 'teacher@example.test', role: 'teacher' },
    { uid: defaultStudentId, fullName: 'Nguyễn Minh Anh', nickname: 'Minh Anh', email: 'student@example.test', role: 'student' },
    { uid: 'student-luna', fullName: 'Trần Khánh Linh', nickname: 'Luna', role: 'student' },
    { uid: 'student-kai', fullName: 'Đỗ Minh Khôi', nickname: 'Kai', role: 'student' },
    { uid: 'student-nova', fullName: 'Lê Thanh Hà', nickname: 'Nova', role: 'student' },
  ];
  const assignments = [
    { assignmentId: 'leadership-listening', title: sampleTitle, description: 'Luyện từ vựng về khả năng lãnh đạo, thành ngữ trong ngữ cảnh và nghe điền từ qua bài phát biểu của Taylor Swift.', type: 'listening', template: true, questions: worksheet.questions },
    { assignmentId: 'leadership-shadowing', title: 'Leadership Speech', description: 'Nghe, nhắc lại và so sánh nhịp điệu với bài phát biểu mẫu của Taylor Swift.', type: 'shadowing', startTime: 94, endTime: 258,
      files: { media: { fileName: worksheet.videoPath.split('/').at(-1), storagePath: worksheet.videoPath, fileRole: 'material', fileType: 'video' } } },
  ].map(assignment => ({ ...assignment, teacherId, status: 'published', version: 1, maxAttempts: 2, lateSubmissionAllowed: false, createdAt: now }));
  const classMemberships = users.filter(user => user.role === 'student').map((user, index) => ({
    studentId: user.uid, classId: index === 3 ? 'class-2' : 'class-1', status: 'active', joinedAt: now,
  }));
  const assignmentTargets = assignments.flatMap((assignment, index) => classes.map(group => ({
    assignmentId: assignment.assignmentId, classId: group.classId, teacherId, status: 'published',
    startAt: now - day, deadline: now + (5 + index * 2) * day, maxAttempts: assignment.maxAttempts,
  })));
  const submissions = classMemberships.slice(1).map(({ studentId, classId }, index) => ({
    submissionId: 'sample-' + studentId, assignmentId: assignments[0].assignmentId, assignmentVersion: 1,
    type: 'listening', teacherId, studentId, classId, attemptNo: 1, status: 'graded', gradingStatus: 'completed',
    score: [35, 31, 33][index], maxScore: 38, answers: [], submittedAt: now - day,
  }));
  const seed = {
    users, classes, classMemberships, assignments, assignmentTargets, submissions,
    classTeachers: classes.map(({ classId }) => ({ classId, teacherId, status: 'active' })),
    assignmentAnswerKeys: {}, notifications: [],
  };

  function read() {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : structuredClone(seed);
  }

  function change(edit) {
    const state = read();
    const result = edit(state);
    localStorage.setItem(key, JSON.stringify(state));
    return result;
  }

  function session() {
    const uid = sessionStorage.getItem(key) || localStorage.getItem(key + '-session');
    return read().users.find(user => user.uid === uid);
  }

  function login(uid, remember = false) {
    change(() => {});
    logout();
    (remember ? localStorage : sessionStorage).setItem(remember ? key + '-session' : key, uid);
  }

  function logout() {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key + '-session');
  }

  function studentClasses(state, uid) {
    const members = state.classMemberships.filter(member => member.studentId === uid && member.status === 'active');
    return state.classes.filter(group => group.status === 'active' && members.some(member => member.classId === group.classId));
  }

  function teacherClasses(state, uid) {
    return state.classes.filter(group => state.classTeachers.some(relation => relation.classId === group.classId && relation.teacherId === uid && relation.status === 'active'));
  }

  function studentTargets(state, uid) {
    const ids = studentClasses(state, uid).map(group => group.classId);
    return state.assignmentTargets.flatMap(target => {
      const assignment = state.assignments.find(item => item.assignmentId === target.assignmentId);
      return ids.includes(target.classId) && assignment && ['published', 'closed'].includes(assignment.status)
        ? [{ assignment, target }] : [];
    });
  }

  function attempts(state, uid, assignmentId, classId) {
    return state.submissions.filter(item => item.studentId === uid && item.assignmentId === assignmentId && (!classId || item.classId === classId));
  }

  function availability(assignment, target, previous) {
    if (assignment.status !== 'published' || target.status !== 'published') return 'Bài tập đã đóng.';
    if (target.startAt && target.startAt > Date.now()) return 'Bài tập chưa đến thời gian mở.';
    if (target.deadline && target.deadline < Date.now() && !assignment.lateSubmissionAllowed) return 'Bài tập đã quá hạn.';
    if (previous.filter(item => item.submittedAt).length >= target.maxAttempts) return 'Bạn đã dùng hết số lần làm.';
    return '';
  }

  function draft(state, user, assignment, target) {
    const previous = attempts(state, user.uid, assignment.assignmentId, target.classId);
    const allAttempts = attempts(state, user.uid, assignment.assignmentId);
    const issue = availability(assignment, target, allAttempts);
    if (issue) throw new Error(issue);
    const existing = previous.find(item => item.status === 'in_progress');
    if (existing) return existing;
    const result = {
      submissionId: id(), assignmentId: assignment.assignmentId, classId: target.classId,
      studentId: user.uid, teacherId: assignment.teacherId, assignmentVersion: assignment.version,
      type: assignment.type, status: 'in_progress', gradingStatus: 'pending', attemptNo: Math.max(0, ...allAttempts.map(item => item.attemptNo)) + 1,
      startedAt: Date.now(), answers: [],
    };
    state.submissions.push(result);
    return result;
  }

  function notify(state, userId, title, content, type, href) {
    state.notifications.push({ notificationId: id(), userId, title, content, type, href, isRead: false, createdAt: Date.now() });
  }

  function submit(state, result, assignment, target) {
    if (!result || result.status !== 'in_progress') throw new Error('Bài này đã được nộp hoặc không còn tồn tại.');
    const current = studentTargets(state, result.studentId).find(item =>
      item.assignment.assignmentId === assignment.assignmentId && item.target.classId === target.classId);
    if (!current || current.assignment.version !== result.assignmentVersion) throw new Error('Bài tập không còn khả dụng.');
    const otherAttempts = attempts(state, result.studentId, result.assignmentId).filter(item => item.submissionId !== result.submissionId);
    const issue = availability(current.assignment, current.target, otherAttempts);
    if (issue) throw new Error(issue);
    Object.assign(result, { status: 'submitted', submittedAt: Date.now(), isLate: Boolean(current.target.deadline && current.target.deadline < Date.now()) });
    notify(state, result.studentId, 'Đã nhận bài nộp', assignment.title, 'result', 'submission-detail.html?id=' + result.submissionId);
  }

  function rankings(state, classId) {
    const byStudent = new Map();
    for (const result of state.submissions) {
      if (!['graded', 'returned'].includes(result.status) || result.isLate || result.type !== 'listening' ||
          !result.maxScore || (classId && result.classId !== classId)) continue;
      if (!byStudent.has(result.studentId)) byStudent.set(result.studentId, new Map());
      const scores = byStudent.get(result.studentId);
      const score = 100 * result.score / result.maxScore;
      if (score > (scores.get(result.assignmentId) ?? -1)) scores.set(result.assignmentId, score);
    }
    return [...byStudent].map(([uid, scores]) => ({
      uid, nickname: state.users.find(user => user.uid === uid)?.nickname || 'Học sinh',
      totalScore: Math.round([...scores.values()].reduce((sum, score) => sum + score, 0)),
      completedAssignments: scores.size,
    })).sort((a, b) => b.totalScore - a.totalScore || b.completedAssignments - a.completedAssignments || a.nickname.localeCompare(b.nickname, 'vi'));
  }

  function id() {
    return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function normalize(value) {
    return value.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-').trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
  }

  function blobTransaction(mode, operation) {
    return new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error('Trình duyệt không hỗ trợ lưu tệp cục bộ.'));
        return;
      }
      const request = indexedDB.open(key + '-files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction('files', mode);
        const action = operation(transaction.objectStore('files'));
        transaction.oncomplete = () => { database.close(); resolve(action.result); };
        transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    });
  }

  const saveFile = (path, file) => blobTransaction('readwrite', store => store.put(file, path));
  const openFile = async path => {
    if (!path) return '';
    // Bài tập và bài nộp cũ có thể còn lưu đường dẫn trước khi chuyển thư mục.
    if (path.startsWith('../File tải lên/')) path = path.slice(1);
    if (path.startsWith('./File tải lên/')) return encodeURI(path);
    const file = await blobTransaction('readonly', store => store.get(path));
    if (!file) throw new Error('Tệp không còn trên trình duyệt này.');
    return URL.createObjectURL(file);
  };
  const removeFile = path => blobTransaction('readwrite', store => store.delete(path));

  return { read, change, login, logout, session, defaultStudentId, teacherId, studentClasses, teacherClasses,
    studentTargets, attempts, availability, draft, submit, notify, rankings, id, normalize, saveFile, openFile, removeFile };
})();

