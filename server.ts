import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SPREADSHEET_ID_REGEX = /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,120})/;
const GID_REGEX = /^\d{1,20}$/;

function parseGoogleSheetUrl(rawUrl: string): { spreadsheetId: string; gid: string } | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length < 20 || trimmed.length > 500) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'docs.google.com') {
    return null;
  }

  const idMatch = parsed.pathname.match(SPREADSHEET_ID_REGEX);
  if (!idMatch) return null;
  const spreadsheetId = idMatch[1];

  let gid = parsed.searchParams.get('gid') || '';
  if (!gid && parsed.hash) {
    const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    gid = hashParams.get('gid') || '';
  }
  if (!gid || !GID_REGEX.test(gid)) {
    gid = '0';
  }

  return { spreadsheetId, gid };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/sheet-sync', async (req, res) => {
    const { sheetUrl } = (req.body || {}) as { sheetUrl?: string };
    const parsed = parseGoogleSheetUrl(sheetUrl || '');

    if (!parsed) {
      res.status(400).json({
        error:
          'Đường link Google Sheet chưa đúng định dạng. Vui lòng dán link dạng https://docs.google.com/spreadsheets/d/...',
      });
      return;
    }

    const exportUrl = `https://docs.google.com/spreadsheets/d/${parsed.spreadsheetId}/export?format=csv&gid=${parsed.gid}`;

    try {
      const response = await fetch(exportUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
        headers: {
          Accept: 'text/csv,text/plain;q=0.9,*/*;q=0.8',
          'User-Agent': 'LumioWorkSync/1.0',
        },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const bodyText = await response.text();

      if (response.status === 401 || response.status === 403 || contentType.includes('text/html')) {
        res.status(403).json({
          error:
            'Không thể đọc file Google Sheet này (có thể đang ở chế độ riêng tư). Hãy kiểm tra file đã bật chia sẻ "Bất kỳ ai có đường liên kết -> Người xem".',
        });
        return;
      }

      if (!response.ok) {
        res.status(response.status).json({
          error: `Google Sheet phản hồi lỗi (${response.status}). Kiểm tra lại đường link hoặc mã tab (gid).`,
        });
        return;
      }

      if (!bodyText || bodyText.trim().length < 10) {
        res.status(422).json({
          error: 'Tab Google Sheet hiện tại không có dữ liệu lịch làm việc.',
        });
        return;
      }

      res.json({
        csvText: bodyText,
        spreadsheetId: parsed.spreadsheetId,
        gid: parsed.gid,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'TimeoutError';
      res.status(504).json({
        error: isTimeout
          ? 'Kết nối tới Google Sheet bị quá thời gian. Vui lòng thử lại.'
          : 'Không thể kết nối tới Google Sheet vào lúc này.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lumio WorkSync server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
