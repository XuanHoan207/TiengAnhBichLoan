'use strict';

const word = (() => {
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  async function documentXml(file) {
    if (file.size > 4_000_000) throw new Error('Tệp đáp án Word tối đa 4 MB.');
    const bytes = await file.arrayBuffer();
    const zip = new DataView(bytes);
    let end = zip.byteLength - 22;
    while (end >= 0 && end >= zip.byteLength - 65_557 && zip.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0 || end < zip.byteLength - 65_557) throw new Error('Tệp này không phải DOCX hợp lệ.');
    let entry = zip.getUint32(end + 16, true);
    const count = zip.getUint16(end + 10, true);
    const decoder = new TextDecoder();
    for (let index = 0; index < count; index++) {
      if (zip.getUint32(entry, true) !== 0x02014b50) break;
      const length = zip.getUint16(entry + 28, true);
      const name = decoder.decode(new Uint8Array(bytes, entry + 46, length));
      if (name === 'word/document.xml') {
        const offset = zip.getUint32(entry + 42, true);
        const size = zip.getUint32(entry + 20, true);
        const expected = zip.getUint32(entry + 24, true);
        const mode = zip.getUint16(entry + 10, true);
        const start = offset + 30 + zip.getUint16(offset + 26, true) + zip.getUint16(offset + 28, true);
        if (expected > 2_000_000 || (mode !== 0 && mode !== 8)) throw new Error('Không hỗ trợ định dạng hoặc kích thước tệp Word này.');
        const content = new Blob([new Uint8Array(bytes, start, size)]);
        if (mode === 0) return content.text();
        const reader = content.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const chunks = [];
        let total = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.length;
            if (total > 2_000_000) throw new Error('Nội dung tệp Word quá lớn.');
            chunks.push(value);
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
        return new Blob(chunks).text();
      }
      entry += 46 + length + zip.getUint16(entry + 30, true) + zip.getUint16(entry + 32, true);
    }
    throw new Error('Không tìm thấy nội dung trong tệp Word.');
  }

  async function leadershipKey(file) {
    let xml;
    try { xml = new DOMParser().parseFromString(await documentXml(file), 'application/xml'); }
    catch (error) {
      if (error instanceof RangeError) throw new Error('Tệp DOCX bị lỗi hoặc thiếu dữ liệu.');
      throw error;
    }
    const tables = [...xml.getElementsByTagNameNS(ns, 'tbl')].map(table =>
      [...table.getElementsByTagNameNS(ns, 'tr')].map(row =>
        [...row.getElementsByTagNameNS(ns, 'tc')].map(cell =>
          [...cell.getElementsByTagNameNS(ns, 't')].map(text => text.textContent).join('').trim())));
    const [part1, part2, part3] = tables;
    const answers = {};
    if (part1?.[0]?.length === 10 && part1[1]?.length === 10) {
      part1[0].forEach((number, index) => { answers['p1-' + number] = part1[1][index]; });
      part2?.slice(1).forEach(([number, answer]) => { answers['p2-' + number] = answer; });
      part3?.slice(1).forEach(([first, firstAnswer, second, secondAnswer]) => {
        answers['p3-' + first] = firstAnswer;
        answers['p3-' + second] = secondAnswer;
      });
    }
    if (worksheet.questions.some(question => !answers[question.questionId] ||
      (question.part === 1 && !question.options.some(option => option.id === answers[question.questionId])))) {
      throw new Error('Tệp chưa đúng mẫu Leadership_Answer_Key.docx với 10, 8 và 20 đáp án.');
    }
    return answers;
  }

  return { leadershipKey };
})();

