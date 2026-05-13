export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  if (req.method === 'OPTIONS') return res.status(200).end();
  
  const { message, history = [] } = req.body;
  const SHEET_CSV = process.env.SHEET_CSV_URL;
  const OPENAI_KEY = process.env.OPENAI_API_KEY;
  
  try {
    const sheet = await fetch(SHEET_CSV).then(r => r.text());
    const products = sheet.split('\n').slice(1).map(row => {
      const [ma, ten, gia, anh, mota] = row.split(',').map(s => s.trim().replace(/"/g,''));
      return { ma: ma?.toUpperCase(), ten, gia: parseInt(gia)||0, anh, mota };
    }).filter(p => p.ma);

    const keyword = message.toUpperCase();
    const sp = products.find(p => keyword.includes(p.ma) || keyword.includes(p.ten?.toUpperCase()));

    let productContext = sp? 
      `Khách hỏi SP: ${sp.ten} - Mã: ${sp.ma} - Giá: ${sp.gia.toLocaleString()}đ. Mô tả: ${sp.mota}. Link ảnh: ${sp.anh}. Báo giá đúng và chốt Zalo 0943505689.` 
      : `Danh sách mã: ${products.map(p=>p.ma).join(', ')}. Nếu hỏi chung thì xin diện tích nhà để tư vấn combo.`;

    const gpt = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: `Bạn là trợ lý AI Công ty TNHH Phát Đạt SmartTech, Thanh Hóa. Chuyên phong thủy, smarthome Lumi/Vconnex/Hunonic. Hotline 0943505689. Trả lời ngắn gọn. ${productContext}` },
       ...history.slice(-6),
          { role: 'user', content: message }
        ],
        temperature: 0.3
      })
    }).then(r => r.json());

    res.status(200).json({ 
      reply: gpt.choices[0].message.content, 
      product: sp || null 
    });
  } catch (e) {
    res.status(500).json({ reply: 'Lỗi hệ thống. Gọi 0943 505 689 giúp em ạ.' });
  }
}
