import { ImageResponse } from 'next/og';

// The picture shown when a ThirdIdea link is shared on social media or chat.
export const runtime = 'edge';
export const alt = 'ThirdIdea: one studio for every AI model';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const CHIPS = ['Veo 3', 'Kling', 'Sora 2', 'Nano Banana', 'Midjourney', 'FLUX', 'Seedance', 'GPT Image'];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', background: '#06070d', color: '#eceef7', fontFamily: 'sans-serif', position: 'relative' }}>
        <div style={{ position: 'absolute', top: -160, right: -120, width: 620, height: 620, borderRadius: 620, background: 'radial-gradient(circle, rgba(124,92,255,0.55), rgba(6,7,13,0) 70%)', display: 'flex' }} />
        <div style={{ position: 'absolute', bottom: -220, left: 260, width: 560, height: 560, borderRadius: 560, background: 'radial-gradient(circle, rgba(34,211,238,0.35), rgba(6,7,13,0) 70%)', display: 'flex' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 36 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg, #7c5cff, #22d3ee)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <div style={{ position: 'absolute', left: 14, top: 16, width: 14, height: 14, borderRadius: 14, background: '#fff', display: 'flex' }} />
            <div style={{ position: 'absolute', right: 14, top: 16, width: 14, height: 14, borderRadius: 14, background: 'rgba(255,255,255,0.75)', display: 'flex' }} />
            <div style={{ position: 'absolute', left: 25, bottom: 13, width: 14, height: 14, borderRadius: 14, background: '#fff', display: 'flex' }} />
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, display: 'flex' }}>ThirdIdea</div>
        </div>
        <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, display: 'flex', flexDirection: 'column' }}>
          <span>One studio for</span>
          <span style={{ color: '#b9a8ff' }}>every AI model</span>
        </div>
        <div style={{ fontSize: 30, color: '#a7adc6', marginTop: 24, display: 'flex' }}>Images, videos, voice and ads with 600+ models. Start free.</div>
        <div style={{ display: 'flex', gap: 12, marginTop: 40, flexWrap: 'wrap' }}>
          {CHIPS.map((chip) => (
            <div key={chip} style={{ display: 'flex', padding: '10px 20px', borderRadius: 999, border: '1px solid #2a3156', background: 'rgba(13,16,32,0.9)', fontSize: 24, color: '#d9dcef' }}>{chip}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
