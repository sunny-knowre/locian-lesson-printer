import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

app.use(express.static(join(__dirname, 'public')));

// GET /api/curriculum?t_no=
app.get('/api/curriculum', async (req, res) => {
  const t_no = Number(req.query.t_no);
  if (!t_no) return res.status(400).json({ error: 'Missing t_no' });
  try {
    const [rows] = await pool.query(
      `SELECT CH.NO AS chap_no, CH.SEQ AS chap_seq, CH.NAME AS chap_name,
              LS.NO AS less_no, LS.SEQ AS less_seq, LS.NAME AS less_name
       FROM TBC CH
       LEFT JOIN TBC LS ON LS.P_NO = CH.NO
       WHERE CH.T_NO = ? AND CH.LEV = 1
       ORDER BY CH.SEQ, LS.SEQ`,
      [t_no]
    );

    const chapMap = new Map();
    for (const r of rows) {
      if (!chapMap.has(r.chap_no)) {
        chapMap.set(r.chap_no, { no: r.chap_no, seq: r.chap_seq, name: r.chap_name, lessons: [] });
      }
      if (r.less_no) {
        chapMap.get(r.chap_no).lessons.push({ no: r.less_no, seq: r.less_seq, name: r.less_name });
      }
    }

    res.set('Cache-Control', 'no-store').json([...chapMap.values()]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/lesson-problems/:lessonId
app.get('/api/lesson-problems/:lessonId', async (req, res) => {
  const lessonId = Number(req.params.lessonId);
  if (!lessonId) return res.status(400).json({ error: 'Missing lessonId' });
  // semester=1: only data served in semester curricula (AF_S = 1)
  const dataFilter = req.query.semester === '1'
    ? 'T.AF_S = 1 AND T.AF != 9'
    : '(T.AF = 1 OR T.AF_S = 1) AND T.AF != 9 AND T.AF_S != 9';
  try {
    const [rows] = await pool.query(
      `SELECT group_id, group_name, group_seq, pattern_id, pattern_name, pattern_seq,
              unit_id, data_id, problem_id, run_seq, concept, concept_sinod,
              step_main_question, question, solution, tip
       FROM (
         SELECT
           G.NO AS group_id, G.NAME AS group_name, G.SEQ AS group_seq,
           P.NO AS pattern_id, P.NAME AS pattern_name, P.SEQ AS pattern_seq,
           M.NO AS unit_id,
           T.NO AS data_id,
           pl.NO AS problem_id,
           pl.SEQ AS run_seq,
           pl.NAME AS concept,
           pl.CONCEPT_SINOD AS concept_sinod,
           pl.QUESTION_MAIN AS step_main_question,
           pl.QUESTION AS question,
           pl.SOLUTION AS solution,
           pl.BRIDGE AS tip,
           ROW_NUMBER() OVER (PARTITION BY M.NO ORDER BY G.SEQ, P.SEQ, T.NO, pl.SEQ) AS rn
         FROM TBC G
         INNER JOIN TBC P ON P.P_NO = G.NO AND P.LEV = 4
         INNER JOIN TBC_RELATION R ON R.S_NO = P.NO AND R.TYPE = 2
         INNER JOIN TBM M ON M.NO = R.M_NO
         INNER JOIN TBM_DATA T ON T.M_NO = M.NO
           AND ${dataFilter}
         INNER JOIN TBQ pl ON pl.DATA = T.NO AND pl.LEVEL = 1 AND pl.AF = 1
         WHERE G.P_NO = ? AND G.LEV = 3
           AND G.NAME NOT LIKE '%보류%' AND G.NAME NOT LIKE '%삭제%'
           AND P.NAME NOT LIKE '%보류%' AND P.NAME NOT LIKE '%삭제%'
       ) ranked
       WHERE rn = 1
       ORDER BY group_seq, pattern_seq, data_id, run_seq`,
      [lessonId]
    );

    const groupMap = new Map();
    for (const row of rows) {
      if (!groupMap.has(row.group_id)) {
        groupMap.set(row.group_id, { seq: row.group_seq, name: row.group_name, patterns: new Map() });
      }
      const group = groupMap.get(row.group_id);
      if (!group.patterns.has(row.pattern_id)) {
        group.patterns.set(row.pattern_id, { seq: row.pattern_seq, name: row.pattern_name, problems: [] });
      }
      group.patterns.get(row.pattern_id).problems.push({
        unitId: row.unit_id,
        dataId: row.data_id,
        problemId: row.problem_id,
        runSeq: row.run_seq,
        concept: row.concept,
        conceptSinod: row.concept_sinod,
        stepMainQuestion: row.step_main_question,
        question: row.question,
        solution: row.solution,
        tip: row.tip,
      });
    }

    const result = [...groupMap.values()].map(g => ({
      seq: g.seq,
      name: g.name,
      patterns: [...g.patterns.values()].map(p => ({ seq: p.seq, name: p.name, problems: p.problems })),
    }));
    res.json(result);
  } catch (err) {
    console.error('[lesson-problems]', err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = Number(process.env.PORT) || 3334;
app.listen(PORT, () => {
  console.log(`Lesson Printer running at http://localhost:${PORT}`);
});
