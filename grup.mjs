const nomorDari = (id) => String(id).split('@')[0];

export function pasangNotifikasi(client) {
  client.onGlobalParticipantsChanged(async (event) => {
    console.log('[grup] kejadian:', JSON.stringify(event));

    const { action, chat } = event;
    if (action !== 'add' && action !== 'remove') return;

    // 'who' bisa berupa satu id atau daftar id
    const daftar = [].concat(event.who ?? []);

    for (const id of daftar) {
      const nomor = nomorDari(id);
      const teks =
        action === 'add'
          ? `👋 Selamat datang, @${nomor}! Ketik /%menu untuk melihat fitur bot.`
          : `👋 @${nomor} telah keluar dari grup.`;

      try {
        await client.sendTextWithMentions(chat, teks);
      } catch (err) {
        console.error('[grup] gagal mention, kirim biasa:', err.message ?? err);
        try {
          await client.sendText(chat, teks);
        } catch (err2) {
          console.error('[grup] gagal kirim:', err2.message ?? err2);
        }
      }
    }
  });
}
