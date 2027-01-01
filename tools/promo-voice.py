#!/usr/bin/env python3
"""按 promo-script.json 合成男女双声 AI 配音与对齐时间轴（含 xfade 时间压缩）。"""
import asyncio, json, os, re, subprocess, sys, wave
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.environ.get('PROMO_SCRIPT', os.path.join(ROOT, 'tools', 'promo-script.json'))
OUT = os.environ.get('PROMO_VOICE_OUT', os.path.join(ROOT, 'promo', '.voice'))
FFMPEG = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
REUSE = '--reuse' in sys.argv


def dur(path):
    r = subprocess.run([FFMPEG, '-i', path], capture_output=True, text=True)
    m = re.search(r'Duration:\s*(\d+):(\d+):(\d+\.\d+)', r.stderr)
    if not m:
        raise RuntimeError('无法读取时长: ' + path)
    return round(int(m.group(1))*3600 + int(m.group(2))*60 + float(m.group(3)), 3)


async def synth(text, voice, path):
    """合成单句 mp3，并用 SentenceBoundary 事件返回精确语音时长（秒）。"""
    if REUSE and os.path.exists(path) and os.path.getsize(path) > 1000:
        return dur(path)
    com = edge_tts.Communicate(text, voice['id'], rate=voice.get('rate', '+0%'), pitch=voice.get('pitch', '+0Hz'))
    audio = bytearray()
    last_end = 0
    async for chunk in com.stream():
        ct = chunk.get('type') if isinstance(chunk, dict) else chunk.type
        if ct == 'audio':
            data = chunk.get('data') if isinstance(chunk, dict) else chunk.data
            audio.extend(data)
        elif ct in ('WordBoundary', 'SentenceBoundary'):
            off = chunk.get('offset') if isinstance(chunk, dict) else chunk.offset
            du = chunk.get('duration') if isinstance(chunk, dict) else chunk.duration
            last_end = max(last_end, (off + du) / 10_000_000)
    with open(path, 'wb') as f:
        f.write(audio)
    return round(last_end + 0.15, 3) if last_end > 0 else 0.0


def ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


async def main():
    cfg = json.load(open(SCRIPT, encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True)
    XF = float(cfg.get('xfade', 0))
    lines = []
    t = 0.0
    for si, sc in enumerate(cfg['scenes']):
        s_start = t
        for li, ln in enumerate(sc['lines']):
            v = cfg['voices'][ln['v']]
            path = os.path.join(OUT, f'L{si:02d}_{li:02d}.mp3')
            for attempt in range(3):
                try:
                    d = await synth(ln['voice'], v, path)
                    break
                except Exception:
                    if attempt == 2:
                        raise
                    await asyncio.sleep(0.8)
            # xfade 会吃掉前 si 个转场各 XF 秒，音轨同步前移以保证音画字幕严格对齐
            shift = si * XF
            lines.append({'scene': si, 'sceneId': sc['id'], 'voice': ln['v'],
                          'text': ln['sub'], 'hl': ln.get('hl', []), 'style': ln.get('style', 'normal'),
                          'path': path, 'start': round(t - shift, 4), 'end': round(t + d - shift, 4), 'dur': d})
            print(f"  [{si}:{li}] {ln['v']:6s} {d:5.2f}s  {ln['sub']}")
            t += d + cfg['gapLine']
        t -= cfg['gapLine']
        sc['audioStart'] = round(s_start - si * XF, 4)
        sc['audioEnd'] = round(t - si * XF, 4)
        sc['audioDur'] = round(t - s_start, 4)
        t += cfg['gapScene']

    total_raw = sum(s['audioDur'] for s in cfg['scenes']) + cfg['gapScene'] * (len(cfg['scenes']) - 1)
    total = round(total_raw - XF * (len(cfg['scenes']) - 1), 3)
    # 逐句解码成 PCM 后按时间轴写入，避免老版 ffmpeg amix 随活跃输入减少而不断放大增益
    from array import array
    SR = 48000
    buf = bytearray(int(round(total * SR)) * 4)
    for ln in lines:
        raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-i', ln['path'],
                              '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'],
                             capture_output=True, check=True).stdout
        a = array('h')
        a.frombytes(raw[:len(raw) - len(raw) % 4])
        peak = max((abs(x) for x in a), default=0) or 1
        gain = min(2.0, 0.70 * 32767 / peak)
        if abs(gain - 1) > 0.02:
            a = array('h', (max(-32767, min(32767, int(x * gain))) for x in a))
        off = int(round(ln['start'] * SR)) * 4
        chunk = a.tobytes()
        buf[off:off + len(chunk)] = chunk[:max(0, len(buf) - off)]
    wav = os.path.join(OUT, 'voice.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(buf)

    srt = os.path.join(OUT, 'subs.srt')
    with open(srt, 'w', encoding='utf-8') as f:
        for i, ln in enumerate(lines, 1):
            f.write(f"{i}\n{ts(ln['start'])} --> {ts(ln['end'])}\n{ln['text']}\n\n")

    json.dump({'config': cfg, 'lines': lines, 'total': total, 'voiceWav': wav, 'srt': srt},
              open(os.path.join(OUT, 'timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'\n✓ 配音完成：{len(lines)} 句，xfade 压缩后总时长 {total:.2f}s')
    for s in cfg['scenes']:
        print(f"  幕 {s['id']:10s} {s['audioStart']:6.2f} → {s['audioEnd']:6.2f}  ({s['audioDur']:.2f}s)")


if __name__ == '__main__':
    asyncio.run(main())
