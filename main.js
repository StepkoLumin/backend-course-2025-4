// --- Імпорти модулів ---
const fs = require('fs').promises;
const http = require('http');
const { Command } = require('commander');
const { XMLBuilder } = require('fast-xml-parser');

// --- Налаштування командного рядка ---
const program = new Command();
program
  .requiredOption('-i, --input <path>', 'шлях до JSON файлу')
  .requiredOption('-h, --host <host>', 'адреса сервера')
  .requiredOption('-p, --port <port>', 'порт сервера');

program.parse(process.argv);
const options = program.opts();

// --- HTTP сервер ---
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${options.host}:${options.port}`);
    const query = url.searchParams;

    // 1. Зчитуємо JSON
    const data = JSON.parse(await fs.readFile(options.input, 'utf-8'));

    // 2. Фільтрація
    let filtered = data;
    const minPetalLength = parseFloat(query.get('min_petal_length'));

    if (!isNaN(minPetalLength)) {
      filtered = filtered.filter(item => item.petalLength > minPetalLength);
    }

    // 3. Якщо variety=true → додаємо поле variety
    let result = filtered.map(item => {
      const obj = {
        petal_length: item.petalLength,
        petal_width: item.petalWidth,
      };
      if (query.get('variety') === 'true') {
        obj.variety = item.variety;
      }
      return obj;
    });

    // 4. Формуємо XML
    const builder = new XMLBuilder({ ignoreAttributes: false });
    const xml = builder.build({ irises: { flower: result } });

    // 5. Відправляємо XML
    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end(xml);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Помилка: ' + err.message);
  }
});

// --- Запуск сервера ---
server.listen(options.port, options.host, () => {
  console.log(`Сервер працює на http://${options.host}:${options.port}`);
});
