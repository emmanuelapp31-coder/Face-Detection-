'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, CheckCircle2, ChevronRight, CircleAlert, ImagePlus, LoaderCircle, ScanFace, ShieldCheck, Sparkles, Upload, Video, X } from 'lucide-react';

type Detection = { name?: string; confidence?: number; box?: { x1:number; y1:number; x2:number; y2:number } };
type Result = { success?:boolean; detected?:boolean; targetClass?:string; detections?:Detection[]; matches?:Detection[]; imageShape?:number[]|null; error?:string };

export default function Home() {
  const [mode, setMode] = useState<'upload'|'camera'>('upload');
  const [file, setFile] = useState<File|null>(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState<Result|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream|null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { streamRef.current?.getTracks().forEach(t => t.stop()); }, []);

  function resetResult() { setResult(null); setError(''); }
  function chooseFile(next: File|null) {
    if (!next) return;
    if (!next.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (next.size > 10*1024*1024) { setError('Please choose an image smaller than 10 MB.'); return; }
    setFile(next); setPreview(URL.createObjectURL(next)); resetResult(); setMode('upload'); stopCamera();
  }
  function onFileChange(e: ChangeEvent<HTMLInputElement>) { chooseFile(e.target.files?.[0] ?? null); e.target.value = ''; }
  async function startCamera() {
    resetResult(); setFile(null); setPreview(''); setMode('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream; setCameraOn(true);
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
    } catch { setError('Camera access was blocked or is unavailable. Allow camera permission in your browser, or upload a photo instead.'); }
  }
  function stopCamera() { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; setCameraOn(false); }
  async function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob|null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
    if (!blob) { setError('Could not capture the camera image. Please try again.'); return; }
    const captured = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
    setFile(captured); setPreview(URL.createObjectURL(blob)); stopCamera();
  }
  async function detect() {
    if (!file) return;
    setBusy(true); setError(''); setResult(null);
    try {
      const form = new FormData(); form.append('file', file);
      const response = await fetch('/api/detect', { method: 'POST', body: form });
      const data: Result = await response.json();
      if (!response.ok) throw new Error(data.error || 'Detection failed. Please try again.');
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  function clearAll() { stopCamera(); setFile(null); setPreview(''); setResult(null); setError(''); setMode('upload'); }

  return <main className="min-h-screen">
    <nav className="nav-wrap"><div className="nav inner"><a className="brand" href="#top"><span className="brand-icon"><ScanFace size={22}/></span><span>Face<span className="brand-accent">Check</span></span></a><div className="nav-right"><span className="live-dot"/> AI detection system <span className="nav-pill">BETA</span></div></div></nav>
    <section id="top" className="hero inner"><div className="eyebrow"><Sparkles size={14}/> CUSTOM AI FACE DETECTION</div><h1>Is it <span>Emmanuel?</span></h1><p className="hero-copy">Upload a photo or use your camera. Our trained AI model will analyse the image and check whether Emmanuel is detected.</p>
      <div className="trust-row"><span><ShieldCheck size={16}/> Secure connection</span><span><ScanFace size={16}/> Custom-trained model</span><span><Video size={16}/> Camera or photo</span></div>
    </section>
    <section className="workspace inner">
      <div className="panel main-panel">
        <div className="panel-head"><div><div className="step-label">YOUR IMAGE</div><h2>Start detection</h2></div><span className="step-count">01 / 02</span></div>
        <div className="tabs"><button className={mode==='upload'?'tab active':'tab'} onClick={()=>{setMode('upload');stopCamera();resetResult();}}><Upload size={16}/> Upload photo</button><button className={mode==='camera'?'tab active':'tab'} onClick={startCamera}><Camera size={16}/> Use camera</button></div>
        {mode==='upload' ? <div className={'dropzone '+(preview?'has-preview':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files[0]||null);}}>
          {preview ? <div className="preview-wrap"><img src={preview} alt="Selected image preview" className="preview-image"/><button className="remove-image" onClick={clearAll} aria-label="Remove image"><X size={17}/></button><div className="image-tag"><CheckCircle2 size={14}/> Image ready</div></div> : <div className="empty-state"><div className="upload-icon"><ImagePlus size={27}/></div><h3>Drop your image here</h3><p>or browse files on your device</p><button className="browse-btn" onClick={()=>inputRef.current?.click()}>Choose an image <ChevronRight size={16}/></button><span className="file-hint">JPG, PNG or WEBP · Max 10 MB</span></div>}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/*" hidden onChange={onFileChange}/>
        </div> : <div className="camera-box">{cameraOn ? <><video ref={videoRef} className="camera-video" autoPlay muted playsInline/><div className="camera-overlay"><span className="camera-live"><span className="live-dot"/> CAMERA LIVE</span></div><button className="capture-btn" onClick={capture}><Camera size={18}/> Capture photo</button></> : <div className="camera-empty"><Camera size={34}/><p>Start your camera to take a photo</p><button className="browse-btn" onClick={startCamera}>Enable camera <ChevronRight size={16}/></button></div>}</div>}
        {error && <div className="error-box"><CircleAlert size={17}/><span>{error}</span></div>}
        <div className="action-row"><button className="detect-btn" disabled={!file||busy} onClick={detect}>{busy ? <><LoaderCircle className="spin" size={18}/> Analysing image...</> : <><ScanFace size={18}/> Detect face <ChevronRight size={17}/></>}</button><span className="privacy-note"><ShieldCheck size={14}/> Your image is only sent for analysis</span></div>
      </div>
      <div className="panel result-panel"><div className="panel-head"><div><div className="step-label">AI ANALYSIS</div><h2>Detection result</h2></div><span className="step-count">02 / 02</span></div>
        {!result && !busy ? <div className="result-empty"><div className="result-orbit"><ScanFace size={35}/></div><h3>Waiting for an image</h3><p>Your result will appear here after you run the AI detection.</p><div className="result-mini"><span className="mini-dot"/> Ready to analyse</div></div> : busy ? <div className="result-empty"><LoaderCircle className="spin loading-icon" size={38}/><h3>Analysing your image</h3><p>Your image is being processed by the trained Ultralytics model.</p><div className="loading-line"><span/></div></div> : result && <div className="result-content">
          <div className={result.detected?'verdict success':'verdict not-found'}><div className="verdict-icon">{result.detected?<CheckCircle2 size={27}/>:<CircleAlert size={27}/>}</div><div><span className="verdict-label">{result.detected?'MATCH FOUND':'NO MATCH FOUND'}</span><h3>{result.detected?'Emmanuel detected':'Emmanuel not detected'}</h3><p>{result.detected?'The model found a detection matching the target class.':'The model did not return a detection matching the configured target class.'}</p></div></div>
          <div className="stats-grid"><div className="stat-card"><span>Target class</span><strong>{result.targetClass}</strong></div><div className="stat-card"><span>All detections</span><strong>{result.detections?.length ?? 0}</strong></div></div>
          <div className="detection-list"><h4>Detected objects</h4>{(result.detections||[]).length ? result.detections?.map((d,i)=><div className="detection-item" key={i}><span className="detection-name"><span className="mini-dot"/>{d.name||'Unknown class'}</span><strong>{typeof d.confidence==='number'?`${(d.confidence*100).toFixed(1)}%`:'—'}</strong></div>) : <p className="no-detections">No objects were returned by the model.</p>}</div>
          <p className="disclaimer">This result reflects the model's prediction, not a verified identity. Accuracy depends on the training data and image quality.</p>
        </div>}
      </div>
    </section>
    <section className="how inner"><div className="how-title"><span className="step-label">SIMPLE PROCESS</span><h2>How it works</h2></div><div className="how-grid"><div className="how-card"><span>01</span><Upload size={21}/><h3>Upload or capture</h3><p>Choose an image or take a photo with your device camera.</p></div><div className="how-card"><span>02</span><Sparkles size={21}/><h3>AI analysis</h3><p>Your image is securely sent to your custom-trained Ultralytics model.</p></div><div className="how-card"><span>03</span><CheckCircle2 size={21}/><h3>View the result</h3><p>See whether the target class was detected and review confidence scores.</p></div></div></section>
    <footer className="footer inner"><a className="brand" href="#top"><span className="brand-icon"><ScanFace size={19}/></span><span>Face<span className="brand-accent">Check</span></span></a><span>Powered by a custom Ultralytics model</span><span>© {new Date().getFullYear()} FaceCheck</span></footer>
  </main>;
}
