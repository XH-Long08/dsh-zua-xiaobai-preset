window.__ModuleLoader__.load({
  id: '@local/dsh-zua-xiaobai-preset',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const TYPE_ID = '@local/zua-panel';
    const KIND = 'zua-panel';
    const STORE_KEY = 'zua-panel.timetable.v2';
    const WEEK_KEY = 'zua-panel.week.v1';

    try {
      localStorage.removeItem('zua-amap-key');
    } catch {}


    const LINKS = [
      ['教务系统', 'http://jwglxt.zua.edu.cn/eams/loginExt.action'],
      ['智慧门户', 'https://sfrz.zua.edu.cn/'],
      ['教务处', 'https://jwc.zua.edu.cn/'],
      ['选课指南', 'https://jwc.zua.edu.cn/jwgl/xsxkzn.htm'],
      ['图书馆', 'https://lib.zua.edu.cn/'],
      ['校医院', 'https://xyy.zua.edu.cn/'],
      ['招生办', 'http://zsxxw.zua.edu.cn/'],
      ['学校官网', 'https://www.zua.edu.cn/'],
    ];

    const SEM1_START = new Date(2026, 8, 7);
    const SEM1_EXAM = new Date(2027, 0, 11);
    const SEM1_END = new Date(2027, 0, 18);
    const SEM2_START = new Date(2027, 1, 22);
    const SEM2_EXAM = new Date(2027, 5, 28);
    const SEM2_END = new Date(2027, 6, 5);

    const DAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const SLOT_TIMES = [
      { label: '1-2', start: '08:00', end: '09:40' },
      { label: '3-4', start: '10:00', end: '11:40' },
      { label: '5-6', start: '14:30', end: '16:10' },
      { label: '7-8', start: '16:30', end: '18:10' },
      { label: '9-10', start: '19:30', end: '21:10' },
    ];
    const DAY_CHARS = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };

    const dayDiff = (a, b) => Math.round((a - b) / 86400000);
    const fmt = (d) => `${d.getMonth() + 1}月${d.getDate()}日`;

    function weekInfo(now) {
      if (now < SEM2_START) {
        const week = Math.floor(dayDiff(now, SEM1_START) / 7) + 1;
        return {
          semester: '第一学期',
          week,
          examIn: dayDiff(SEM1_EXAM, now),
          endIn: dayDiff(SEM1_END, now),
          examLabel: '考试周',
          endLabel: '寒假',
        };
      }
      const week = Math.floor(dayDiff(now, SEM2_START) / 7) + 1;
      return {
        semester: '第二学期',
        week,
        examIn: dayDiff(SEM2_EXAM, now),
        endIn: dayDiff(SEM2_END, now),
        examLabel: '考试周',
        endLabel: '暑假',
      };
    }

    function loadTimetable() {
      try {
        const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem('zua-panel.timetable.v1');
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    }

    function saveTimetable(list) {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(list));
      } catch {}
    }

    function loadWeek() {
      try {
        const value = Number(localStorage.getItem(WEEK_KEY));
        return Number.isFinite(value) && value > 0 ? value : 0;
      } catch {
        return 0;
      }
    }

    function saveWeek(week) {
      try {
        if (week) localStorage.setItem(WEEK_KEY, String(week));
        else localStorage.removeItem(WEEK_KEY);
      } catch {}
    }

    function weekIncluded(weeks, week) {
      if (!weeks) return true;
      const text = String(weeks).replace(/[第周\s]/g, '');
      for (const part of text.split(',')) {
        if (!part) continue;
        const [a, b] = part.split('-').map((v) => parseInt(v, 10));
        if (!Number.isFinite(a)) continue;
        if (!Number.isFinite(b) ? week === a : week >= a && week <= b) return true;
      }
      return false;
    }

    function normalizeRows(rows) {
      return (Array.isArray(rows) ? rows : [])
        .map((r) => ({
          day: Number(r.day) || DAY_CHARS[r.day] || 0,
          periods: String(r.periods || r.time || '').trim(),
          name: String(r.name || r.course || '').trim(),
          place: String(r.place || r.location || '').trim(),
          weeks: String(r.weeks || r.week || '').trim(),
        }))
        .filter((r) => r.day >= 1 && r.day <= 7 && r.periods);
    }

    function parseTimetable(text) {
      const out = [];
      for (const line of String(text).split(/\r?\n/)) {
        const s = line.trim();
        if (!s) continue;
        const m = s.match(/^周([一二三四五六日天])\s*([0-9]+(?:\s*[-~～至]\s*[0-9]+)?)\s*节?\s*(.*)$/);
        if (!m) continue;
        let rest = m[3] || '';
        let weeks = '';
        const wm = rest.match(/(?:第)?\s*([0-9]+(?:\s*[-,，]\s*[0-9]+)*)\s*周\s*$/);
        if (wm) {
          weeks = wm[1].replace(/\s+/g, '');
          rest = rest.slice(0, wm.index).trim();
        }
        const parts = rest.split(/\s+/);
        const name = parts.shift() || '';
        const place = parts.join(' ');
        out.push({
          day: DAY_CHARS[m[1]],
          periods: m[2].replace(/\s+/g, '').replace(/[~～至]/g, '-'),
          name,
          place,
          weeks,
        });
      }
      return out;
    }

    function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text);
          return true;
        }
      } catch {}
      return false;
    }

    async function downscale(dataUrl, maxWidth) {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('图片解码失败'));
        image.src = dataUrl;
      });
      if (img.width <= maxWidth) return dataUrl;
      const scale = maxWidth / img.width;
      const canvas = document.createElement('canvas');
      canvas.width = maxWidth;
      canvas.height = Math.round(img.height * scale);
      const context = canvas.getContext('2d');
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.85);
    }

    async function sliceImage(dataUrl, maxWidth = 1000, sliceHeight = 1400, overlap = 120) {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('图片解码失败'));
        image.src = dataUrl;
      });
      const scale = Math.min(1, maxWidth / img.width);
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);
      const full = document.createElement('canvas');
      full.width = width;
      full.height = height;
      full.getContext('2d').drawImage(img, 0, 0, width, height);
      if (height <= sliceHeight + overlap) return [full.toDataURL('image/jpeg', 0.85)];
      const slices = [];
      const step = sliceHeight - overlap;
      for (let y = 0; y < height; y += step) {
        const h = Math.min(sliceHeight, height - y);
        if (h < 150 && slices.length) break;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = h;
        canvas.getContext('2d').drawImage(full, 0, y, width, h, 0, 0, width, h);
        slices.push(canvas.toDataURL('image/jpeg', 0.85));
        if (y + h >= height) break;
      }
      return slices;
    }

    const card = {
      background: 'var(--dsw-alias-bg-layer-1, rgba(127,127,127,0.06))',
      border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.22))',
      borderRadius: '12px',
      padding: '12px 14px',
    };
    const sectionTitle = {
      fontSize: '12px',
      fontWeight: 600,
      opacity: 0.7,
      letterSpacing: '0.02em',
      margin: '0 0 8px',
    };
    const chipStyle = {
      display: 'inline-flex',
      alignItems: 'center',
      padding: '4px 10px',
      borderRadius: '999px',
      border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.25))',
      color: 'var(--dsw-alias-label-primary, inherit)',
      fontSize: '12px',
      lineHeight: 1.4,
      background: 'transparent',
      cursor: 'pointer',
    };
    const btnStyle = {
      padding: '4px 10px',
      borderRadius: '8px',
      border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.3))',
      background: 'transparent',
      color: 'var(--dsw-alias-label-primary, inherit)',
      fontSize: '12px',
      cursor: 'pointer',
    };

    function slotOf(periods) {
      const first = parseInt(String(periods || '').split(/[-~～]/)[0], 10);
      if (!Number.isFinite(first)) return 0;
      return Math.max(1, Math.min(5, Math.ceil(first / 2)));
    }

    function slotTime(periods) {
      const index = slotOf(periods);
      return index ? SLOT_TIMES[index - 1] : undefined;
    }

    function timeToMinutes(value) {
      const [hour, minute] = String(value || '').split(':').map((part) => parseInt(part, 10));
      return (hour || 0) * 60 + (minute || 0);
    }

    function UpcomingBar({ rows, week, today, now }) {
      const list = rows
        .filter((c) => c.day === today && weekIncluded(c.weeks, week))
        .map((c) => ({ course: c, info: slotTime(c.periods) }))
        .filter((item) => item.info)
        .sort((a, b) => timeToMinutes(a.info.start) - timeToMinutes(b.info.start));
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const ongoing = list.find(
        (item) => timeToMinutes(item.info.start) <= nowMinutes && nowMinutes <= timeToMinutes(item.info.end),
      );
      const next = list.find((item) => timeToMinutes(item.info.start) > nowMinutes);
      const target = ongoing || next;
      let text;
      if (target) {
        const state = ongoing ? '正在上课' : '即将开始';
        text = `${state} · 第 ${target.info.label} 节 ${target.info.start}-${target.info.end} · ${target.course.name}${
          target.course.place ? ' · ' + target.course.place : ''
        }`;
      } else {
        text = list.length ? '今天的课已经结束' : '今天没课';
      }
      const accent = ongoing ? '#1a9e6b' : 'var(--dsw-alias-brand-primary, #2f6fed)';
      return h(
        'div',
        {
          style: {
            marginTop: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            borderLeft: `3px solid ${accent}`,
            background: ongoing ? 'rgba(26,158,107,0.14)' : 'rgba(47,111,237,0.13)',
            color: 'var(--dsw-alias-label-primary, inherit)',
            fontSize: '12px',
            fontWeight: 600,
            lineHeight: 1.45,
          },
        },
        text,
      );
    }

    function CourseGrid({ rows, week, today }) {
      const cells = {};
      for (const c of rows) {
        if (!weekIncluded(c.weeks, week)) continue;
        const slot = slotOf(c.periods);
        if (!slot || !c.day) continue;
        const key = slot + '-' + c.day;
        (cells[key] = cells[key] || []).push(c);
      }
      const days = ['一', '二', '三', '四', '五', '六', '日'];
      const slotLabels = ['1-2', '3-4', '5-6', '7-8', '9-10'];
      const th = { padding: '4px 2px', fontSize: '10px', fontWeight: 600, opacity: 0.65, textAlign: 'center' };
      const td = {
        border: '.5px solid rgba(127,127,127,0.18)',
        padding: '2px',
        verticalAlign: 'top',
        minWidth: '40px',
        height: '46px',
      };
      return h(
        'div',
        { style: { overflowX: 'auto', marginTop: '6px' } },
        h(
          'table',
          { style: { borderCollapse: 'collapse', width: '100%', tableLayout: 'fixed' } },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', { style: th }, ''),
              days.map((d, i) =>
                h(
                  'th',
                  {
                    key: d,
                    style: {
                      ...th,
                      color: i + 1 === today ? 'var(--dsw-alias-brand-primary, #2f6fed)' : 'inherit',
                    },
                  },
                  d,
                ),
              ),
            ),
          ),
          h(
            'tbody',
            null,
            slotLabels.map((label, si) =>
              h(
                'tr',
                { key: label },
                h(
                  'td',
                  { style: { ...td, textAlign: 'center', whiteSpace: 'nowrap' } },
                  h('div', { style: { fontSize: '10px', fontWeight: 600 } }, label),
                  h(
                    'div',
                    { style: { fontSize: '9px', opacity: 0.55, marginTop: '1px' } },
                    `${SLOT_TIMES[si].start}-${SLOT_TIMES[si].end}`,
                  ),
                ),
                days.map((d, di) => {
                  const list = cells[si + 1 + '-' + (di + 1)] || [];
                  const isToday = di + 1 === today;
                  return h(
                    'td',
                    {
                      key: d + si,
                      style: { ...td, background: isToday ? 'rgba(47,111,237,0.06)' : 'transparent' },
                    },
                    list.map((c, i) =>
                      h(
                        'div',
                        {
                          key: i,
                          title: `${c.name}${c.place ? ' · ' + c.place : ''}${c.weeks ? '（' + c.weeks + '周）' : ''}`,
                          style: {
                            margin: '1px 0',
                            padding: '3px 4px',
                            borderRadius: '5px',
                            background: 'rgba(47,111,237,0.14)',
                            fontSize: '10px',
                            lineHeight: 1.25,
                            overflow: 'hidden',
                          },
                        },
                        h(
                          'div',
                          { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                          c.name || '课程',
                        ),
                        c.place
                          ? h(
                              'div',
                              { style: { opacity: 0.65, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                              c.place,
                            )
                          : null,
                      ),
                    ),
                  );
                }),
              ),
            ),
          ),
        ),
      );
    }

    function OpenButton({ sessionId, useSessions }) {
      const preset = useSessions
        ? useSessions((state) => state.byId[sessionId]?.projectionValues?.agentPreset)
        : undefined;
      if (preset !== 'zua-xiaobai') return null;
      return h(
        'button',
        {
          type: 'button',
          title: '打开郑航面板',
          style: { ...btnStyle, padding: '4px 8px', marginLeft: '2px' },
          onClick: () => {
            try {
              window.__zuaPanelOpen && window.__zuaPanelOpen();
            } catch {}
          },
        },
        '郑航',
      );
    }

    const BILL_KEY = 'zua-bills-v1';
    const BILL_LIMIT = 20;
    const BILL_CATEGORIES = ['餐饮', '交通', '购物', '学习', '娱乐', '医疗', '住宿', '通讯', '其他'];
    const CATEGORY_RULES = [
      ['餐饮', /饭|餐|食堂|外卖|美团|饿了么|奶茶|咖啡|肯德基|麦当劳|瑞幸|蜜雪|烧烤|火锅|面|粉|小吃/],
      ['交通', /地铁|公交|打车|滴滴|出租|火车|高铁|机票|加油|停车|车费|共享单车/],
      ['购物', /淘宝|京东|拼多多|超市|丹尼斯|商场|天猫|唯品会|便利店|衣服|鞋|日用品/],
      ['学习', /书|打印|文具|课程|考试|学费|教材|知网|论文|培训/],
      ['娱乐', /电影|游戏|健身|KTV|演出|会员|视频|腾讯|爱奇艺|B站|网易云/],
      ['医疗', /医院|药|诊所|挂号|体检|牙科/],
      ['住宿', /房租|宿舍|水电|物业|宾馆|酒店/],
      ['通讯', /话费|流量|宽带|手机费/],
    ];

    function guessCategory(desc) {
      const text = String(desc || '');
      for (const [category, pattern] of CATEGORY_RULES) if (pattern.test(text)) return category;
      return '其他';
    }

    function loadBills() {
      try {
        const raw = localStorage.getItem(BILL_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    }

    function saveBills(list) {
      try {
        localStorage.setItem(BILL_KEY, JSON.stringify(list));
      } catch {}
    }

    function todayISO() {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }

    function normalizeDate(value) {
      const text = String(value || '').trim().replace(/[/.年]/g, '-').replace(/月/g, '-').replace(/日/g, '');
      const match = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (match) return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
      const short = text.match(/^(\d{1,2})-(\d{1,2})$/);
      if (short) return `${new Date().getFullYear()}-${short[1].padStart(2, '0')}-${short[2].padStart(2, '0')}`;
      return '';
    }

    function parseAmount(value) {
      const num = parseFloat(String(value || '').replace(/[^\d.-]/g, ''));
      return Number.isFinite(num) ? Math.abs(num) : NaN;
    }

    function monthOf(date) {
      return String(date || '').slice(0, 7);
    }

    function currentMonth() {
      return todayISO().slice(0, 7);
    }

    function BillsPanel() {
      const [bills, setBills] = React.useState(loadBills);
      const [month, setMonth] = React.useState(currentMonth);
      const [date, setDate] = React.useState(todayISO);
      const [amount, setAmount] = React.useState('');
      const [desc, setDesc] = React.useState('');
      const [category, setCategory] = React.useState('auto');
      const [msg, setMsg] = React.useState('');
      const [shot, setShot] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [csv, setCsv] = React.useState('');
      const fileRef = React.useRef(null);

      const update = (list) => {
        setBills(list);
        saveBills(list);
        window.dispatchEvent(new Event('zua-wallet-sync'));
      };

      React.useEffect(() => {
        const sync = () => setBills(loadBills());
        window.addEventListener('zua-wallet-sync', sync);
        return () => window.removeEventListener('zua-wallet-sync', sync);
      }, []);
      const add = () => {
        const value = parseAmount(amount);
        const day = normalizeDate(date);
        if (!value || !day) {
          setMsg('填写日期和金额');
          return;
        }
        const row = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: day,
          amount: Math.round(value * 100) / 100,
          desc: desc.trim() || '未备注',
          category: category === 'auto' ? guessCategory(desc) : category,
        };
        update([row, ...bills]);
        setAmount('');
        setDesc('');
        setMsg('已记录');
      };

      const remove = (id) => {
        update(bills.filter((b) => b.id !== id));
      };

      const exportCsv = () => {
        const rows = [['日期', '金额', '说明', '分类']];
        for (const b of bills) rows.push([b.date, b.amount.toFixed(2), b.desc, b.category]);
        const text = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        try {
          const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = 'zua-bills.csv';
          a.click();
          URL.revokeObjectURL(url);
        } catch {}
      };

      const splitCsvLine = (line) => {
        const out = [];
        let cur = '';
        let quoted = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (quoted) {
            if (ch === '"') {
              if (line[i + 1] === '"') {
                cur += '"';
                i++;
              } else {
                quoted = false;
              }
            } else {
              cur += ch;
            }
          } else if (ch === '"') {
            quoted = true;
          } else if (ch === ',') {
            out.push(cur);
            cur = '';
          } else {
            cur += ch;
          }
        }
        out.push(cur);
        return out;
      };

      const importCsv = () => {
        const lines = csv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        if (!lines.length) {
          setMsg('粘贴 CSV 内容');
          return;
        }
        let headerIndex = -1;
        let header = [];
        for (let i = 0; i < Math.min(lines.length, 6); i++) {
          const cols = splitCsvLine(lines[i]).map((c) => c.trim());
          if (cols.some((c) => /交易时间|交易对方|金额\(元\)|收\/支|日期|时间/.test(c))) {
            header = cols;
            headerIndex = i;
            break;
          }
        }
        let index = { date: 0, amount: 1, desc: 2 };
        let typeIndex = -1;
        if (headerIndex >= 0) {
          const find = (names) => header.findIndex((h) => names.some((n) => h.includes(n)));
          index = {
            date: find(['交易时间', '时间', '日期']),
            amount: find(['金额']),
            desc: find(['交易对方', '商户名称', '说明', '商品', '备注']),
          };
          typeIndex = find(['收/支', '收支']);
        }
        const start = headerIndex >= 0 ? headerIndex + 1 : 0;
        const added = [];
        for (let i = start; i < lines.length; i++) {
          const cols = splitCsvLine(lines[i]);
          if (typeIndex >= 0) {
            const type = (cols[typeIndex] || '').trim();
            if (type && type !== '支出') continue;
          }
          const day = normalizeDate(cols[index.date]);
          const value = parseAmount(cols[index.amount]);
          const text = (cols[index.desc] || '未备注').replace(/"/g, '').trim();
          if (!day || !value) continue;
          added.push({
            id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            date: day,
            amount: Math.round(value * 100) / 100,
            desc: text || '未备注',
            category: guessCategory(text),
          });
        }
        if (!added.length) {
          setMsg('没识别到记录；微信/支付宝流水请确认含「交易时间、金额、交易对方」列');
          return;
        }
        update([...added.slice(0, 500), ...bills]);
        setCsv('');
        setMsg(`已导入 ${added.length} 条`);
      };

      const parseBillImage = async (file) => {
        setBusy(true);
        setMsg('正在识别…');
        try {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('读取图片失败'));
            reader.readAsDataURL(file);
          });
          const slices = await sliceImage(dataUrl);
          setShot(slices[0] || '');
          const collected = [];
          let lastError = '';
          for (let i = 0; i < slices.length; i++) {
            setMsg(`OCR 识别中 ${i + 1}/${slices.length}…`);
            try {
              const response = await fetch('http://127.0.0.1:27127/zua-panel/bills/parse', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ mode: 'ocr', dataUrl: slices[i] }),
                signal: AbortSignal.timeout(180000),
              });
              const raw = await response.text();
              let payload = {};
              try {
                payload = JSON.parse(raw);
              } catch {}
              if (!response.ok) throw new Error(payload.error || raw.slice(0, 120) || `HTTP ${response.status}`);
              if (payload.error) lastError = payload.error;
              const list = Array.isArray(payload.transactions) ? payload.transactions : [];
              collected.push(...list);
            } catch (error) {
              lastError = error && error.message ? error.message : String(error);
            }
          }

          let list = collected;
          if (!list.length) {
            const response = await fetch('http://127.0.0.1:27127/zua-panel/bills/parse', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ dataUrl: await downscale(dataUrl, 1100) }),
              signal: AbortSignal.timeout(180000),
            });
            const raw = await response.text();
            let payload = {};
            try {
              payload = JSON.parse(raw);
            } catch {}
            if (!response.ok) throw new Error(payload.error || raw.slice(0, 120) || `HTTP ${response.status}`);
            if (payload.error) lastError = payload.error;
            list = Array.isArray(payload.transactions) ? payload.transactions : [];
          }

          if (!list.length) throw new Error(lastError || '没识别到支出记录');
          const seen = new Set();
          const added = [];
          for (const item of list) {
            const date = normalizeDate(item.date) || todayISO();
            const amount = Math.abs(Number(item.amount) || 0);
            const desc = item.desc || '未备注';
            if (!amount) continue;
            const key = `${amount}|${desc}`;
            if (seen.has(key)) continue;
            seen.add(key);
            added.push({
              id: `${Date.now()}-${seen.size}-${Math.random().toString(36).slice(2, 6)}`,
              date,
              amount,
              desc,
              category: BILL_CATEGORIES.includes(item.category) ? item.category : guessCategory(desc),
            });
          }
          if (!added.length) throw new Error(lastError || '识别结果没有有效金额');
          const kept = added.slice(0, BILL_LIMIT);
          update([...kept, ...bills]);
          setMsg(`已导入 ${kept.length} 笔${added.length > BILL_LIMIT ? `（超过 ${BILL_LIMIT} 条，只取前 ${BILL_LIMIT} 条）` : ''}`);
        } catch (error) {
          setMsg(`识别失败：${error && error.message ? error.message : error}`);
        } finally {
          setBusy(false);
        }
      };

      const monthBills = bills.filter((b) => monthOf(b.date) === month);
      const total = monthBills.reduce((sum, b) => sum + b.amount, 0);
      const byCategory = {};
      for (const b of monthBills) byCategory[b.category] = (byCategory[b.category] || 0) + b.amount;
      const ranked = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

      return h(
        'div',
        { style: { height: '100%', overflow: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px', color: 'var(--dsw-alias-label-primary, inherit)' } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700 } },
          h(WalletMascot, { size: 28 }),
          '郑航账单',
        ),
        h(
          'div',
          { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
          h('div', { style: sectionTitle }, '本月统计'),
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            h('input', { type: 'month', value: month, onChange: (e) => setMonth(e.target.value), style: inputStyle }),
            h('span', { style: { fontSize: '20px', fontWeight: 800 } }, `¥${total.toFixed(2)}`),
            h('span', { style: { fontSize: '11px', opacity: 0.6 } }, `${monthBills.length} 笔`),
          ),
          ranked.length
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' } },
                ranked.map(([name, value]) =>
                  h('div', { key: name, style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                    h('span', { style: { width: '38px', fontSize: '11px' } }, name),
                    h('div', { style: { flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(127,127,127,0.15)', overflow: 'hidden' } },
                      h('div', { style: { width: `${total ? (value / total) * 100 : 0}%`, height: '100%', background: 'var(--dsw-alias-brand-primary, #2f6fed)' } }),
                    ),
                    h('span', { style: { width: '60px', textAlign: 'right', fontSize: '11px', opacity: 0.8 } }, `¥${value.toFixed(2)}`),
                  ),
                ),
              )
            : h('div', { style: { fontSize: '11px', opacity: 0.6 } }, '本月还没有记录'),
        ),
        h(
          'div',
          { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
          h('div', { style: sectionTitle }, '记一笔'),
          h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
            h('input', { type: 'date', value: date, onChange: (e) => setDate(e.target.value), style: { ...inputStyle, flex: '1 1 110px' } }),
            h('input', { inputMode: 'decimal', value: amount, onChange: (e) => setAmount(e.target.value), placeholder: '金额', style: { ...inputStyle, flex: '1 1 80px' } }),
            h('select', { value: category, onChange: (e) => setCategory(e.target.value), style: inputStyle },
              h('option', { value: 'auto' }, '自动分类'),
              BILL_CATEGORIES.map((c) => h('option', { key: c, value: c }, c)),
            ),
          ),
          h('input', { value: desc, onChange: (e) => setDesc(e.target.value), placeholder: '说明，如「食堂午饭」', style: inputStyle }),
          h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            h('button', { type: 'button', style: btnStyle, onClick: add }, '添加'),
            h('button', { type: 'button', style: btnStyle, onClick: exportCsv }, '导出 CSV'),
            h(
              'button',
              {
                type: 'button',
                style: btnStyle,
                onClick: () => {
                  localStorage.removeItem(WALLET_HIDDEN);
                  window.dispatchEvent(new Event('zua-wallet-sync'));
                  setMsg('已显示钱包挂件');
                },
              },
              '显示钱包挂件',
            ),
            h('button', { type: 'button', style: btnStyle, onClick: () => { update([]); setMsg('已清空'); } }, '清空全部'),
          ),
          msg ? h('div', { style: { fontSize: '11px', opacity: 0.7 } }, msg) : null,
        ),
        h(
          'div',
          { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
          h('div', { style: sectionTitle }, '截图导入账单'),
          h('input', {
            ref: fileRef,
            type: 'file',
            accept: 'image/*',
            style: { display: 'none' },
            onChange: (event) => {
              const file = event.target.files && event.target.files[0];
              if (file) parseBillImage(file);
              event.target.value = '';
            },
          }),
          h(
            'div',
            { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
            h(
              'button',
              {
                type: 'button',
                style: btnStyle,
                disabled: busy,
                onClick: () => fileRef.current && fileRef.current.click(),
              },
              busy ? '识别中…' : '选择账单截图',
            ),
            shot
              ? h('img', {
                  src: shot,
                  alt: '账单截图',
                  style: { maxHeight: '110px', borderRadius: '8px', border: '.5px solid rgba(127,127,127,0.25)' },
                })
              : null,
          ),
          h(
            'div',
            { style: { fontSize: '11px', opacity: 0.6 } },
            `支持微信/支付宝长截图：自动切片后先 OCR 逐行转写，再解析金额/商户/日期。单次最多 ${BILL_LIMIT} 条；整月账单仍建议用下方 CSV，最准。`,
          ),
        ),
        h(
          'div',
          { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
          h('div', { style: sectionTitle }, 'CSV / 文本导入（长账单推荐）'),
          h('textarea', {
            rows: 3,
            value: csv,
            onChange: (event) => setCsv(event.target.value),
            placeholder: '日期,金额,说明\n2026-11-01,25.5,食堂午饭',
            style: { ...inputStyle, resize: 'vertical' },
          }),
          h(
            'button',
            { type: 'button', style: btnStyle, onClick: importCsv },
            '导入 CSV',
          ),
          h(
            'div',
            { style: { fontSize: '11px', opacity: 0.65, lineHeight: 1.6, marginTop: '2px', whiteSpace: 'pre-wrap' } },
            '导出方法：\n' +
              '微信：我 → 服务 → 钱包 → 账单 → 右上角「…」→ 下载账单 → 用于个人对账 → 填邮箱（解压密码在「微信支付」消息里）。\n' +
              '支付宝：我的 → 账单 → 右上角「…」→ 开具交易流水证明 → 填邮箱（解压密码短信发送）。\n' +
              '把解压后的 CSV 用记事本/Excel 打开，全选复制，粘贴到上方输入框，点「导入 CSV」。\n' +
              '只导入支出，收入/不计收支行会自动跳过；金额带 ¥ 也能识别。',
          ),
        ),
        h(
          'div',
          { style: { ...card, display: 'flex', flexDirection: 'column', gap: '6px' } },
          h('div', { style: sectionTitle }, `记录（${monthBills.length} 笔）`),
          monthBills.length
            ? monthBills.slice(0, 80).map((b) =>
                h('div', { key: b.id, style: { display: 'flex', alignItems: 'center', gap: '8px', borderTop: '.5px solid rgba(127,127,127,0.15)', paddingTop: '5px' } },
                  h('span', { style: { fontSize: '11px', opacity: 0.6, width: '56px' } }, b.date.slice(5)),
                  h('span', { style: { fontSize: '11px', width: '44px' } }, b.category),
                  h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, b.desc),
                  h('span', { style: { fontSize: '12px', fontWeight: 600 } }, `¥${b.amount.toFixed(2)}`),
                  h('button', { type: 'button', style: { ...btnStyle, padding: '2px 6px', fontSize: '10px' }, onClick: () => remove(b.id) }, '删'),
                ),
              )
            : h('div', { style: { fontSize: '11px', opacity: 0.6 } }, '还没有记录'),
        ),
      );
    }

    const WALLET_HIDDEN = 'zua-wallet-hidden';
    const WALLET_POS = 'zua-wallet-pos';
    const TASKS_KEY = 'zua-tasks-v1';
    const CLASS_FIRED_KEY = 'zua-class-fired';
    const CLASS_LEAD_KEY = 'zua-class-lead';

    function loadClassFired() {
      try {
        return JSON.parse(localStorage.getItem(CLASS_FIRED_KEY) || '{}') || {};
      } catch {
        return {};
      }
    }

    function saveClassFired(map) {
      try {
        localStorage.setItem(CLASS_FIRED_KEY, JSON.stringify(map));
      } catch {}
    }

    function loadTasks() {
      try {
        const value = JSON.parse(localStorage.getItem(TASKS_KEY) || '[]');
        return Array.isArray(value) ? value : [];
      } catch {
        return [];
      }
    }

    function saveTasks(list) {
      try {
        localStorage.setItem(TASKS_KEY, JSON.stringify(list));
      } catch {}
    }

    function showTaskToast(task) {
      try {
        window.dispatchEvent(
          new CustomEvent('zua-toast', {
            detail: {
              title: task.toastTitle || '定时任务完成',
              body: `${task.time} ${task.title}${task.note ? ' · ' + task.note : ''}`,
            },
          }),
        );
      } catch {}
    }

    function ToastHost() {
      const [toasts, setToasts] = React.useState([]);
      React.useEffect(() => {
        const handler = (event) => {
          const detail = (event && event.detail) || {};
          const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
          setToasts((prev) => [...prev, { id, title: detail.title || '提示', body: detail.body || '' }]);
          setTimeout(() => {
            setToasts((prev) => prev.filter((toast) => toast.id !== id));
          }, 6000);
        };
        window.addEventListener('zua-toast', handler);
        return () => window.removeEventListener('zua-toast', handler);
      }, []);
      if (!toasts.length) return null;
      return h(
        'div',
        {
          style: {
            position: 'fixed',
            right: '18px',
            bottom: '170px',
            zIndex: 70,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            width: '280px',
            pointerEvents: 'none',
          },
        },
        toasts.map((toast) =>
          h(
            'div',
            {
              key: toast.id,
              style: {
                background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
                border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.25))',
                borderLeft: '3px solid #1a9e6b',
                borderRadius: '10px',
                padding: '10px 12px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                color: 'var(--dsw-alias-label-primary, inherit)',
              },
            },
            h('div', { style: { fontSize: '12px', fontWeight: 700, marginBottom: '2px' } }, toast.title),
            toast.body ? h('div', { style: { fontSize: '11px', opacity: 0.65, lineHeight: 1.4 } }, toast.body) : null,
          ),
        ),
      );
    }

    function loadWalletPos() {
      try {
        const value = JSON.parse(localStorage.getItem(WALLET_POS) || 'null');
        if (value && Number.isFinite(value.x) && Number.isFinite(value.y)) return value;
      } catch {}
      return null;
    }

    function saveWalletPos(pos) {
      try {
        localStorage.setItem(WALLET_POS, JSON.stringify(pos));
      } catch {}
    }

    function WalletMascot({ size = 32 }) {
      return h(
        'svg',
        {
          viewBox: '0 0 64 64',
          width: size,
          height: size,
          'aria-hidden': true,
          style: { display: 'block', flex: '0 0 auto' },
        },
        h('ellipse', { cx: 32, cy: 57, rx: 20, ry: 3.2, fill: 'rgba(0,0,0,0.10)' }),
        h('circle', { cx: 47, cy: 15, r: 9, fill: '#FFD34D', stroke: '#E0A22F', strokeWidth: 1.2 }),
        h(
          'text',
          {
            x: 47,
            y: 19,
            textAnchor: 'middle',
            fontSize: '9',
            fontWeight: 700,
            fill: '#8A5A00',
            fontFamily: 'inherit',
          },
          '¥',
        ),
        h('rect', { x: 6, y: 20, width: 52, height: 33, rx: 12, fill: '#FFB27C' }),
        h('rect', { x: 6, y: 20, width: 52, height: 12, rx: 8, fill: '#FF9A62' }),
        h('rect', { x: 6, y: 26, width: 52, height: 6, fill: '#FF9A62' }),
        h('rect', { x: 41, y: 33, width: 17, height: 15, rx: 7, fill: '#FFD0A6' }),
        h('circle', { cx: 49.5, cy: 40.5, r: 4.6, fill: '#FFF6E9' }),
        h(
          'text',
          {
            x: 49.5,
            y: 43.4,
            textAnchor: 'middle',
            fontSize: '6.2',
            fontWeight: 700,
            fill: '#C96B2E',
            fontFamily: 'inherit',
          },
          '¥',
        ),
        h('circle', { cx: 21, cy: 39, r: 2.7, fill: '#3B2A22' }),
        h('circle', { cx: 20.2, cy: 38.1, r: 0.9, fill: '#FFFFFF' }),
        h('circle', { cx: 31, cy: 39, r: 2.7, fill: '#3B2A22' }),
        h('circle', { cx: 30.2, cy: 38.1, r: 0.9, fill: '#FFFFFF' }),
        h('circle', { cx: 15.5, cy: 43.5, r: 3, fill: '#FF8F8F', opacity: 0.55 }),
        h('circle', { cx: 36.5, cy: 43.5, r: 3, fill: '#FF8F8F', opacity: 0.55 }),
        h('path', {
          d: 'M22.5 44.5 Q26 48 29.5 44.5',
          fill: 'none',
          stroke: '#3B2A22',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M9 34 Q11 37 9 39',
          fill: 'none',
          stroke: '#F08C55',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          opacity: 0.8,
        }),
        h('path', { d: 'M53.5 12.5 l1.2 -2.4 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 z', fill: '#FFE08A' }),
      );
    }

    function WalletWidget() {
      const [hidden, setHidden] = React.useState(() => localStorage.getItem(WALLET_HIDDEN) === '1');
      const [expanded, setExpanded] = React.useState(false);
      const [bills, setBills] = React.useState(loadBills);
      const [amount, setAmount] = React.useState('');
      const [desc, setDesc] = React.useState('');
      const [month, setMonth] = React.useState(currentMonth);
      const [msg, setMsg] = React.useState('');
      const [pos, setPos] = React.useState(
        () => loadWalletPos() || { x: Math.max(8, window.innerWidth - 280), y: Math.max(8, window.innerHeight - 320) },
      );
      const boxRef = React.useRef(null);
      const posRef = React.useRef(pos);
      posRef.current = pos;
      const dragRef = React.useRef(null);
      const movedRef = React.useRef(false);

      const clampPos = (x, y) => {
        const box = boxRef.current;
        const width = box ? box.offsetWidth : 180;
        const height = box ? box.offsetHeight : 48;
        return {
          x: Math.min(Math.max(6, x), Math.max(6, window.innerWidth - width - 6)),
          y: Math.min(Math.max(6, y), Math.max(6, window.innerHeight - height - 6)),
        };
      };

      React.useEffect(() => {
        const onResize = () => setPos((current) => clampPos(current.x, current.y));
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      }, []);

      const onPointerMove = (event) => {
        if (!dragRef.current) return;
        const box = boxRef.current;
        if (!box) return;
        const x = event.clientX - dragRef.current.dx;
        const y = event.clientY - dragRef.current.dy;
        if (Math.abs(x - posRef.current.x) > 2 || Math.abs(y - posRef.current.y) > 2) movedRef.current = true;
        setPos(clampPos(x, y));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        dragRef.current = null;
        saveWalletPos(posRef.current);
      };

      const startDrag = (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        const box = boxRef.current;
        if (!box) return;
        const rect = box.getBoundingClientRect();
        dragRef.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
        movedRef.current = false;
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp, { once: true });
      };

      React.useEffect(() => {
        const sync = () => {
          setBills(loadBills());
          setHidden(localStorage.getItem(WALLET_HIDDEN) === '1');
        };
        window.addEventListener('zua-wallet-sync', sync);
        return () => window.removeEventListener('zua-wallet-sync', sync);
      }, []);

      if (hidden) return null;

      const monthBills = bills.filter((b) => monthOf(b.date) === month);
      const total = monthBills.reduce((sum, b) => sum + b.amount, 0);
      const byCategory = {};
      for (const b of monthBills) byCategory[b.category] = (byCategory[b.category] || 0) + b.amount;
      const ranked = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 3);

      const add = () => {
        const value = parseAmount(amount);
        if (!value) {
          setMsg('填金额');
          return;
        }
        const row = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: todayISO(),
          amount: Math.round(value * 100) / 100,
          desc: desc.trim() || '未备注',
          category: guessCategory(desc),
        };
        const next = [row, ...loadBills()];
        saveBills(next);
        setBills(next);
        setAmount('');
        setDesc('');
        setMsg('已记');
        window.dispatchEvent(new Event('zua-wallet-sync'));
      };

      const hide = () => {
        localStorage.setItem(WALLET_HIDDEN, '1');
        setHidden(true);
        window.dispatchEvent(new Event('zua-wallet-sync'));
      };

      const shellStyle = {
        background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
        border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.25))',
        borderRadius: '14px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
        backdropFilter: 'blur(10px)',
        color: 'var(--dsw-alias-label-primary, #1c2333)',
      };

      if (!expanded) {
        return h(
          'div',
          { ref: boxRef, style: { position: 'fixed', left: pos.x, top: pos.y, zIndex: 60, touchAction: 'none' } },
          h(
            'div',
            {
              role: 'button',
              tabIndex: 0,
              onPointerDown: startDrag,
              onClick: () => {
                if (!movedRef.current) setExpanded(true);
              },
              style: {
                ...shellStyle,
                padding: '8px 12px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'grab',
                userSelect: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              },
            },
            h(WalletMascot, { size: 24 }),
            h('span', { style: { fontSize: '12px' } }, '钱包'),
            h('span', { style: { color: 'var(--dsw-alias-brand-primary, #2f6fed)' } }, `本月 ¥${total.toFixed(2)}`),
            h('span', { style: { fontSize: '10px', opacity: 0.5 } }, '▸'),
          ),
        );
      }

      return h(
        'div',
        {
          ref: boxRef,
          style: { position: 'fixed', left: pos.x, top: pos.y, zIndex: 60, width: '248px', touchAction: 'none' },
        },
        h(
          'div',
          { style: { ...shellStyle, padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px' } },
          h(
            'div',
            {
              onPointerDown: startDrag,
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'move',
                userSelect: 'none',
              },
            },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              h(WalletMascot, { size: 30 }),
              h('div', { style: { fontSize: '13px', fontWeight: 700 } }, '钱包'),
              h('span', { style: { fontSize: '10px', opacity: 0.4 } }, '⠿'),
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '6px' } },
              h('button', { type: 'button', onClick: () => setExpanded(false), style: { ...btnStyle, padding: '2px 7px', fontSize: '11px' } }, '收起'),
              h('button', { type: 'button', onClick: hide, style: { ...btnStyle, padding: '2px 7px', fontSize: '11px' } }, '隐藏'),
            ),
          ),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'baseline', gap: '6px' } },
            h('div', { style: { fontSize: '22px', fontWeight: 800 } }, `¥${total.toFixed(2)}`),
            h('div', { style: { fontSize: '11px', opacity: 0.6 } }, `${monthBills.length} 笔 · ${month}`),
          ),
          ranked.length
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                ranked.map(([name, value]) =>
                  h(
                    'div',
                    { key: name, style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                    h('span', { style: { width: '34px', fontSize: '10px' } }, name),
                    h(
                      'div',
                      { style: { flex: 1, height: '5px', borderRadius: '3px', background: 'rgba(127,127,127,0.16)', overflow: 'hidden' } },
                      h('div', {
                        style: {
                          width: `${total ? (value / total) * 100 : 0}%`,
                          height: '100%',
                          background: 'var(--dsw-alias-brand-primary, #2f6fed)',
                        },
                      }),
                    ),
                    h('span', { style: { width: '52px', textAlign: 'right', fontSize: '10px', opacity: 0.75 } }, `¥${value.toFixed(1)}`),
                  ),
                ),
              )
            : h('div', { style: { fontSize: '10px', opacity: 0.55 } }, '本月还没记账'),
          h(
            'div',
            { style: { display: 'flex', gap: '6px' } },
            h('input', {
              value: amount,
              inputMode: 'decimal',
              onChange: (e) => setAmount(e.target.value),
              placeholder: '金额',
              style: { ...inputStyle, width: '62px', flex: '0 0 62px' },
            }),
            h('input', {
              value: desc,
              onChange: (e) => setDesc(e.target.value),
              placeholder: '午饭、地铁…',
              style: { ...inputStyle, flex: 1, minWidth: 0 },
            }),
            h('button', { type: 'button', onClick: add, style: { ...btnStyle, padding: '4px 9px', fontSize: '11px' } }, '记'),
          ),
          msg ? h('div', { style: { fontSize: '10px', opacity: 0.6 } }, msg) : null,
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                try {
                  window.__zuaOpenBills && window.__zuaOpenBills();
                } catch {}
              },
              style: { ...btnStyle, fontSize: '11px' },
            },
            '打开完整账单',
          ),
        ),
      );
    }

    const inputStyle = {
      padding: '6px 8px',
      fontSize: '12px',
      fontFamily: 'inherit',
      color: 'inherit',
      background: 'transparent',
      border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.3))',
      borderRadius: '8px',
      boxSizing: 'border-box',
    };

    function Panel() {
      const now = new Date();
      const info = weekInfo(now);
      const currentWeek = Math.max(1, Math.min(info.week, 19));
      const [timetable, setTimetable] = React.useState(loadTimetable);
      const [sheetWeek, setSheetWeek] = React.useState(loadWeek);
      const [tasks, setTasks] = React.useState(loadTasks);
      const [taskTitle, setTaskTitle] = React.useState('');
      const [taskTime, setTaskTime] = React.useState('09:00');
      const [taskRepeat, setTaskRepeat] = React.useState('daily');
      const [taskDate, setTaskDate] = React.useState(todayISO());
      const [taskMsg, setTaskMsg] = React.useState('');
      const [classLead, setClassLead] = React.useState(() => {
        const value = Number(localStorage.getItem(CLASS_LEAD_KEY));
        return Number.isFinite(value) && value > 0 ? value : 10;
      });
      const [draft, setDraft] = React.useState('');
      const [msg, setMsg] = React.useState('');
      const [username, setUsername] = React.useState('');
      const [password, setPassword] = React.useState('');
      const [loginBusy, setLoginBusy] = React.useState(false);
      const [loginMsg, setLoginMsg] = React.useState('');
      const [links, setLinks] = React.useState([]);

      const commit = (rows, note) => {
        if (!rows.length) {
          setMsg(note || '没解析出课程，检查课表文本格式');
          return;
        }
        setTimetable(rows);
        saveTimetable(rows);
        setMsg(`已导入 ${rows.length} 条课程`);
      };

      const save = () => {
        const parsed = parseTimetable(draft);
        commit(parsed, '没解析出条目，格式示例：周一 1-2 高等数学 3号教学楼101（1-16周）');
      };

      const clear = () => {
        setTimetable([]);
        saveTimetable([]);
        setSheetWeek(0);
        saveWeek(0);
        setDraft('');
        setMsg('已清空');
      };

      const login = async () => {
        if (!username || !password) {
          setLoginMsg('请填写学号和密码');
          return;
        }
        setLoginBusy(true);
        setLoginMsg('正在登录教务系统…');
        try {
          const res = await fetch('http://127.0.0.1:27127/zua-panel/jw/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ username, password, week: currentWeek }),
            signal: AbortSignal.timeout(60000),
          });
          const raw = await res.text();
          let payload = {};
          try {
            payload = JSON.parse(raw);
          } catch {}
          if (!res.ok) throw new Error(payload.error || raw.slice(0, 120) || `HTTP ${res.status}`);
          setLinks(Array.isArray(payload.links) ? payload.links : []);
          const rows = normalizeRows(payload.courses);
          if (payload.week) {
            setSheetWeek(Number(payload.week));
            saveWeek(Number(payload.week));
          }
          if (rows.length) {
            setTimetable(rows);
            saveTimetable(rows);
            setLoginMsg(
              `已登录 ${payload.username || username}，导入 ${rows.length} 条课程${payload.week ? `（第 ${payload.week} 周）` : ''}`,
            );
          } else {
            setLoginMsg(
              `已登录 ${payload.username || username}，但没解析出课程${payload.error ? `：${payload.error}` : ''}`,
            );
          }
          setPassword('');
        } catch (error) {
          setLoginMsg(`登录失败：${error && error.message ? error.message : error}`);
        } finally {
          setLoginBusy(false);
        }
      };

      const today = now.getDay() === 0 ? 7 : now.getDay();
      const filterWeek = currentWeek;
      const todays = timetable
        .filter((c) => c.day === today && weekIncluded(c.weeks, filterWeek))
        .sort((a, b) => (parseInt(a.periods, 10) || 0) - (parseInt(b.periods, 10) || 0));


      const tasksRef = React.useRef(tasks);
      tasksRef.current = tasks;
      const timetableRef = React.useRef(timetable);
      timetableRef.current = timetable;
      const classLeadRef = React.useRef(classLead);
      classLeadRef.current = classLead;

      React.useEffect(() => {
        const tick = () => {
          const now = new Date();
          const pad = (n) => String(n).padStart(2, '0');
          const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
          const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
          let changed = false;
          const next = tasksRef.current.map((task) => {
            if (!task || !task.time) return task;
            if (task.repeat === 'once') {
              if (!task.date) return task;
              const due = new Date(`${task.date}T${task.time}:00`);
              if (!Number.isNaN(due.getTime()) && now >= due && !task.firedAt) {
                showTaskToast(task);
                changed = true;
                return { ...task, firedAt: now.toISOString() };
              }
              return task;
            }
            if (hhmm >= task.time && task.lastFired !== today) {
              const [h, m] = task.time.split(':').map(Number);
              const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
              if (now - due <= 3600000) showTaskToast(task);
              changed = true;
              return { ...task, lastFired: today };
            }
            return task;
          });
          if (changed) {
            setTasks(next);
            saveTasks(next);
          }

          const info = weekInfo(now);
          const todayNum = now.getDay() === 0 ? 7 : now.getDay();
          const fired = loadClassFired();
          let firedChanged = false;
          for (const course of timetableRef.current) {
            if (!course || course.day !== todayNum) continue;
            if (!weekIncluded(course.weeks, info.week)) continue;
            const slot = slotTime(course.periods);
            if (!slot) continue;
            const [h, m] = slot.start.split(':').map(Number);
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
            const leadMin = classLeadRef.current;
            const due = new Date(start.getTime() - leadMin * 60000);
            const key = `${today}|${course.name}|${course.periods}`;
            if (now >= due && now < start && !fired[key]) {
              fired[key] = true;
              firedChanged = true;
              showTaskToast({
                toastTitle: '上课提醒',
                time: slot.start,
                title: course.name,
                note: `${course.place ? course.place + ' · ' : ''}${leadMin} 分钟后上课`,
              });
            }
          }
          if (firedChanged) {
            for (const key of Object.keys(fired)) {
              if (!key.startsWith(today)) delete fired[key];
            }
            saveClassFired(fired);
          }
        };
        tick();
        const timer = setInterval(tick, 20000);
        return () => clearInterval(timer);
      }, []);

      const addTask = () => {
        const title = taskTitle.trim();
        if (!title) {
          setTaskMsg('填任务名称');
          return;
        }
        if (!/^\d{2}:\d{2}$/.test(taskTime)) {
          setTaskMsg('选择时间');
          return;
        }
        if (taskRepeat === 'once' && !taskDate) {
          setTaskMsg('选择日期');
          return;
        }
        const task = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          time: taskTime,
          repeat: taskRepeat,
          date: taskRepeat === 'once' ? taskDate : '',
        };
        const next = [...tasks, task];
        setTasks(next);
        saveTasks(next);
        setTaskTitle('');
        setTaskMsg('已添加');
      };

      const removeTask = (id) => {
        const next = tasks.filter((task) => task.id !== id);
        setTasks(next);
        saveTasks(next);
      };

      const testToast = () => showTaskToast({ title: '测试提醒', time: taskTime, note: '这是一条测试提示' });

      const linkRow = h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
        LINKS.map(([name, url]) =>
          h(
            'button',
            {
              key: url,
              type: 'button',
              style: chipStyle,
              title: '在右侧内置浏览器打开：' + url,
              onClick: () => {
                let ok = false;
                try {
                  ok = window.__zuaOpenInBrowser && window.__zuaOpenInBrowser(url);
                } catch {}
                if (!ok) {
                  const copied = copyText(url);
                  setMsg(copied ? `内置浏览器打不开「${name}」，链接已复制` : `请手动打开：${url}`);
                }
              },
            },
            name,
          ),
        ),
      );

      return h(
        'div',
        {
          style: {
            height: '100%',
            overflow: 'auto',
            padding: '16px 16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            color: 'var(--dsw-alias-label-primary, inherit)',
            fontSize: '13px',
            lineHeight: 1.55,
          },
        },
        h(
          'div',
          null,
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' } },
            h('div', { style: { fontSize: '15px', fontWeight: 700 } }, '郑航面板'),
            h(
              'button',
              {
                type: 'button',
                style: { ...btnStyle, padding: '2px 8px', fontSize: '11px' },
                onClick: () => {
                  try {
                    window.__zuaOpenBills && window.__zuaOpenBills();
                  } catch {}
                },
              },
              '账单',
            ),
          ),
          h(
            'div',
            { style: card },
            h('div', { style: sectionTitle }, '2026-2027 校历'),
            h(
              'div',
              null,
              `校历第 ${currentWeek} 周${sheetWeek && sheetWeek !== currentWeek ? ` · 课表为第 ${sheetWeek} 周` : ''}`,
            ),
            h(
              'div',
              { style: { marginTop: '4px', opacity: 0.85 } },
              info.examIn > 0
                ? `距${info.examLabel}还有 ${info.examIn} 天（${fmt(new Date(now.getTime() + info.examIn * 86400000))}）`
                : `${info.examLabel}进行中或已结束`,
            ),
            h(
              'div',
              { style: { opacity: 0.85 } },
              info.endIn > 0
                ? `距放${info.endLabel}还有 ${info.endIn} 天`
                : `已放${info.endLabel}，祝假期愉快`,
            ),
            msg
              ? h(
                  'div',
                  {
                    style: {
                      fontSize: '11px',
                      marginTop: '8px',
                      padding: '6px 8px',
                      borderRadius: '8px',
                      background: 'rgba(210,120,90,0.12)',
                      color: 'var(--dsw-alias-label-primary, inherit)',
                    },
                  },
                  msg,
                )
              : null,
          ),
        ),
        h(
          'div',
          null,
          h('div', { style: sectionTitle }, '常用入口'),
          h(
            'div',
            { style: { fontSize: '11px', opacity: 0.55, marginBottom: '6px' } },
            '点击在右侧内置浏览器打开新标签，不调用系统默认程序',
          ),
          linkRow,
        ),
        h(
          'div',
          null,
          h('div', { style: sectionTitle }, '定时任务'),
          h(
            'div',
            { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
            tasks.length
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  tasks.map((task) =>
                    h(
                      'div',
                      {
                        key: task.id,
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '11px',
                          borderTop: '.5px solid rgba(127,127,127,0.18)',
                          paddingTop: '5px',
                        },
                      },
                      h('span', { style: { fontWeight: 700, width: '44px' } }, task.time),
                      h(
                        'span',
                        { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                        `${task.title}${task.repeat === 'once' && task.date ? `（${task.date}）` : '（每天）'}`,
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          style: { ...btnStyle, padding: '2px 6px', fontSize: '10px' },
                          onClick: () => removeTask(task.id),
                        },
                        '删',
                      ),
                    ),
                  ),
                )
              : h('div', { style: { fontSize: '11px', opacity: 0.55 } }, '还没有定时任务'),
            h('input', {
              value: taskTitle,
              onChange: (e) => setTaskTitle(e.target.value),
              placeholder: '任务名称，如「喝水」「交作业」',
              style: inputStyle,
            }),
            h(
              'div',
              { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
              h('input', {
                type: 'time',
                value: taskTime,
                onChange: (e) => setTaskTime(e.target.value),
                style: { ...inputStyle, flex: '1 1 90px' },
              }),
              h(
                'select',
                {
                  value: taskRepeat,
                  onChange: (e) => setTaskRepeat(e.target.value),
                  style: { ...inputStyle, flex: '1 1 80px' },
                },
                h('option', { value: 'daily' }, '每天'),
                h('option', { value: 'once' }, '一次'),
              ),
              taskRepeat === 'once'
                ? h('input', {
                    type: 'date',
                    value: taskDate,
                    onChange: (e) => setTaskDate(e.target.value),
                    style: { ...inputStyle, flex: '1 1 110px' },
                  })
                : null,
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
              h('button', { type: 'button', style: { ...btnStyle, padding: '4px 9px', fontSize: '11px' }, onClick: addTask }, '添加'),
              h(
                'button',
                { type: 'button', style: { ...btnStyle, padding: '4px 9px', fontSize: '11px' }, onClick: testToast },
                '测试提示',
              ),
            ),
            taskMsg ? h('div', { style: { fontSize: '11px', opacity: 0.6 } }, taskMsg) : null,
            h(
              'div',
              { style: { fontSize: '10px', opacity: 0.5, lineHeight: 1.5 } },
              '到点在右下角弹出提示；需要 DSH 保持运行，关闭后不会执行。',
            ),
          ),
        ),
        h(
          'div',
          null,
          h('div', { style: sectionTitle }, '课表'),
          h(
            'div',
            { style: { ...card, display: 'flex', flexDirection: 'column', gap: '8px' } },
            h('div', null, `今天（${DAY_NAMES[today]}）· 第 ${filterWeek} 周：${todays.length ? '' : '没课'}`),
            sheetWeek
              ? h('div', { style: { fontSize: '11px', opacity: 0.6 } }, `课表按第 ${sheetWeek} 周`)
              : null,
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', opacity: 0.6 } },
              '上课前',
              h(
                'select',
                {
                  value: classLead,
                  onChange: (e) => {
                    const value = Number(e.target.value);
                    setClassLead(value);
                    try {
                      localStorage.setItem(CLASS_LEAD_KEY, String(value));
                    } catch {}
                  },
                  style: { ...inputStyle, padding: '2px 4px', fontSize: '10px' },
                },
                [5, 10, 15, 20, 30].map((minutes) => h('option', { key: minutes, value: minutes }, String(minutes))),
              ),
              '分钟提醒（需 DSH 保持运行）',
            ),
            h(UpcomingBar, { rows: timetable, week: filterWeek, today, now }),
            h(CourseGrid, { rows: timetable, week: filterWeek, today }),
            todays.length
              ? h(
                  'ul',
                  { style: { margin: 0, paddingLeft: '18px' } },
                  todays.map((c, i) =>
                    h(
                      'li',
                      { key: i },
                      `${c.periods} 节 · ${c.name || '课程'}${c.place ? ' · ' + c.place : ''}${
                        c.weeks ? `（${c.weeks} 周）` : ''
                      }`,
                    ),
                  ),
                )
              : null,
            h(
              'div',
              { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
              h('input', {
                value: username,
                onChange: (e) => setUsername(e.target.value),
                placeholder: '学号/工号',
                autoComplete: 'username',
                style: {
                  flex: '1 1 120px',
                  minWidth: '110px',
                  padding: '5px 8px',
                  fontSize: '12px',
                  fontFamily: 'inherit',
                  color: 'inherit',
                  background: 'transparent',
                  border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.3))',
                  borderRadius: '8px',
                },
              }),
              h('input', {
                value: password,
                onChange: (e) => setPassword(e.target.value),
                type: 'password',
                placeholder: '密码',
                autoComplete: 'current-password',
                style: {
                  flex: '1 1 110px',
                  minWidth: '100px',
                  padding: '5px 8px',
                  fontSize: '12px',
                  fontFamily: 'inherit',
                  color: 'inherit',
                  background: 'transparent',
                  border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.3))',
                  borderRadius: '8px',
                },
              }),
              h(
                'button',
                { type: 'button', style: btnStyle, disabled: loginBusy, onClick: login },
                loginBusy ? '登录中…' : '登录并导入课表',
              ),
            ),
            loginMsg
              ? h('div', { style: { fontSize: '11px', opacity: 0.7 } }, loginMsg)
              : h(
                  'div',
                  { style: { fontSize: '11px', opacity: 0.6 } },
                  '账号只发给本机 127.0.0.1 的本地服务，再直接登录教务系统；不写入浏览器存储。',
                ),
            links.length
              ? h(
                  'div',
                  { style: { fontSize: '11px', opacity: 0.7, wordBreak: 'break-all' } },
                  `候选课表链接：${links.slice(0, 6).join('  ')}`,
                )
              : null,
            h('textarea', {
              value: draft,
              onChange: (e) => setDraft(e.target.value),
              placeholder: '也可以手动粘贴：\n周一 1-2 高等数学 3号教学楼101 1-16周\n周二 3-4 大学英语 5号教学楼203 1-8周',
              style: {
                width: '100%',
                minHeight: '72px',
                resize: 'vertical',
                fontSize: '12px',
                fontFamily: 'inherit',
                color: 'inherit',
                background: 'transparent',
                border: '.5px solid var(--dsw-alias-border-l3, rgba(127,127,127,0.3))',
                borderRadius: '8px',
                padding: '8px',
                boxSizing: 'border-box',
              },
            }),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
              h('button', { type: 'button', style: btnStyle, onClick: save }, '保存文本课表'),
              h(
                'button',
                {
                  type: 'button',
                  style: btnStyle,
                  onClick: async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      setDraft((prev) => (prev ? prev + '\n' + text : text));
                    } catch {
                      setMsg('读不到剪贴板，请手动粘贴');
                    }
                  },
                },
                '从剪贴板粘贴',
              ),
              h(
                'button',
                {
                  type: 'button',
                  style: btnStyle,
                  onClick: () => {
                    const ok = copyText(JSON.stringify(timetable));
                    setMsg(ok ? `已复制 ${timetable.length} 条课表 JSON，可粘贴到手机版` : '复制失败');
                  },
                },
                '复制课表 JSON',
              ),
              h('button', { type: 'button', style: btnStyle, onClick: clear }, '清空'),
            ),
            h('div', { style: { fontSize: '11px', opacity: 0.55 } }, '课表只存在本机浏览器。'),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(
          () =>
            ctx.sidebarRightTabs.register({
              id: TYPE_ID,
              kind: KIND,
              priority: 'extension',
              title: () => '郑航面板',
              keepMounted: true,
            }),
          'zua-panel: tab type',
        );

        ctx.effect(
          () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TYPE_ID }, Panel),
          'zua-panel: tab body',
        );

        ctx.effect(
          () =>
            ctx.sidebarRightTabs.register({
              id: '@local/zua-panel-bills',
              kind: 'zua-bills',
              priority: 'extension',
              title: () => '郑航账单',
              keepMounted: true,
            }),
          'zua-panel: bills tab type',
        );

        ctx.effect(
          () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: '@local/zua-panel-bills' }, BillsPanel),
          'zua-panel: bills tab body',
        );

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'zua-wallet', order: 50 }, WalletWidget),
        );

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'zua-toast', order: 60 }, ToastHost),
        );

        ctx.effect(() => {
          window.__zuaPanelOpen = () => {
            try {
              ctx.sidebarRight.openTab(KIND);
            } catch {}
          };
          window.__zuaOpenBills = () => {
            try {
              ctx.sidebarRight.openTab('zua-bills');
            } catch {}
          };
          window.__zuaOpenInBrowser = (url) => {
            try {
              ctx.sidebarRight.openTab('browser', { params: { url } });
              return true;
            } catch {
              return false;
            }
          };
          return () => {
            delete window.__zuaPanelOpen;
            delete window.__zuaOpenBills;
            delete window.__zuaOpenInBrowser;
          };
        }, 'zua-panel: open hooks');

        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            { name: 'conversation.input.right', id: 'zua-panel-open', order: 30 },
            OpenButton,
          ),
        );
      },
    };
  },
});
