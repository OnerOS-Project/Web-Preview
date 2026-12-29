import React, { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faScrewdriverWrench, faCamera, faChartBar, faClipboard, faVideo, faPalette, faPenToSquare, faFloppyDisk, faTrash, faCircle, faStop, faPlay } from '@fortawesome/free-solid-svg-icons';
import { systemAlert } from '../../components/SystemAlert';
import { copyText } from '../../utils/clipboard';
import { loadJSON, saveJSON } from '../../utils/storage';
import './toolsapp.css';

const getSelectionBox = ({ from, to }) => ({
  left: Math.min(from.x, to.x),
  top: Math.min(from.y, to.y),
  width: Math.abs(from.x - to.x),
  height: Math.abs(from.y - to.y),
});

function ToolsApp() {
  const [activeTab, setActiveTab] = useState('screenshot');
  
  const [screenshotData, setScreenshotData] = useState(null);
  // "Select Area": drag over the picture to keep a part of it.
  const [isCropping, setIsCropping] = useState(false);
  const [selection, setSelection] = useState(null);
  const [screenshotMode, setScreenshotMode] = useState('fullscreen');
  
  const [cpuUsage, setCpuUsage] = useState(0);
  const [memoryUsage, setMemoryUsage] = useState(0);
  const [processes, setProcesses] = useState([]);
  
  const [clipboardHistory, setClipboardHistory] = useState(() => loadJSON('toolsapp_clipboard', []));
  const [clipboardMonitor, setClipboardMonitor] = useState(false);
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordings, setRecordings] = useState([]);
  const recordingsRef = useRef(recordings);
  recordingsRef.current = recordings;
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  
  const [pickedColor, setPickedColor] = useState('#000000');
  const [colorHistory, setColorHistory] = useState(() => loadJSON('toolsapp_colors', []));
  const canvasRef = useRef(null);
  
  const [notes, setNotes] = useState(() => loadJSON('toolsapp_notes', []));
  const [currentNote, setCurrentNote] = useState('');

  // Recordings live in memory only; older versions stored links that no longer work.
  useEffect(() => {
    localStorage.removeItem('toolsapp_recordings');
    return () => {
      streamRef.current?.getTracks().forEach(track => track.stop());
      recordingsRef.current.forEach(recording => URL.revokeObjectURL(recording.url));
    };
  }, []);

  // Without polling: when something is copied here and when the user comes back.
  useEffect(() => {
    if (!clipboardMonitor) return;
    const capture = () => setTimeout(() => captureClipboard(false), 50);
    captureClipboard(true).then(isAllowed => { if (!isAllowed) setClipboardMonitor(false); });
    document.addEventListener('copy', capture);
    window.addEventListener('focus', capture);
    return () => {
      document.removeEventListener('copy', capture);
      window.removeEventListener('focus', capture);
    };
  }, [clipboardMonitor]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCpuUsage(Math.floor(Math.random() * 100));
      setMemoryUsage(Math.floor(Math.random() * 100));
      
      const openWindows = document.querySelectorAll('.window');
      const processList = Array.from(openWindows).map((win, idx) => {
        const title = win.querySelector('.draggable-window span')?.textContent || 'Unknown';
        return {
          id: idx + 1,
          name: title,
          memory: Math.floor(Math.random() * 200) + 50,
          cpu: Math.floor(Math.random() * 50)
        };
      });
      setProcesses(processList);
    }, 2000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  useEffect(() => {
    if (canvasRef.current && activeTab === 'colorpicker') {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      for (let i = 0; i < 360; i++) {
        ctx.fillStyle = `hsl(${i}, 100%, 50%)`;
        ctx.fillRect(i * (canvas.width / 360), 0, canvas.width / 360, canvas.height / 2);
      }
      
      const gradient = ctx.createLinearGradient(0, canvas.height / 2, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.5, 'rgba(128, 128, 128, 0)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);
    }
  }, [activeTab]);

  const takeScreenshot = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      systemAlert('This browser cannot capture the screen', 'warning');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: screenshotMode === 'window' ? 'window' : 'monitor' }
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      setSelection(null);
      setIsCropping(screenshotMode === 'area');
      setScreenshotData(canvas.toDataURL('image/png'));
    } catch (err) {
      systemAlert(err.name === 'NotAllowedError' ? 'Screenshot cancelled' : `Screenshot failed: ${err.message}`, 'warning');
    } finally {
      stream?.getTracks().forEach(track => track.stop());
    }
  };

  /** Pointer position on the picture, from 0 to 1. */
  const getPicturePoint = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const share = (value) => Math.max(0, Math.min(1, value));
    return { x: share((e.clientX - rect.left) / rect.width), y: share((e.clientY - rect.top) / rect.height) };
  };

  const startSelection = (e) => {
    if (!isCropping) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = getPicturePoint(e);
    setSelection({ from, to: from });
  };

  const cropScreenshot = (e) => {
    if (!isCropping || !selection) return;
    const image = e.currentTarget.querySelector('img');
    const box = getSelectionBox(selection);
    const width = Math.round(box.width * image.naturalWidth);
    const height = Math.round(box.height * image.naturalHeight);
    setSelection(null);
    // A click without a drag selects nothing.
    if (width < 4 || height < 4) return;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(image,
      box.left * image.naturalWidth, box.top * image.naturalHeight, width, height, 0, 0, width, height);
    setIsCropping(false);
    setScreenshotData(canvas.toDataURL('image/png'));
  };

  const downloadScreenshot = () => {
    if (!screenshotData) return;
    const link = document.createElement('a');
    link.href = screenshotData;
    link.download = `screenshot-${Date.now()}.png`;
    link.click();
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia || !window.MediaRecorder) {
      systemAlert('This browser cannot record the screen', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });

      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      const startedAt = Date.now();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunksRef.current, { type: 'video/webm' }));
        setRecordings(previous => [{
          id: Date.now(),
          duration: Math.round((Date.now() - startedAt) / 1000),
          timestamp: new Date().toISOString(),
          name: `Recording ${previous.length + 1}`,
          url,
        }, ...previous]);
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        setIsRecording(false);
      };

      // "Stop sharing" of the browser ends the recording as well.
      stream.getVideoTracks()[0].addEventListener('ended', stopRecording);

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      systemAlert(err.name === 'NotAllowedError' ? 'Recording cancelled' : `Recording failed: ${err.message}`, 'warning');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const playRecording = (url) => {
    window.open(url, '_blank');
  };

  /** Add the clipboard to the history; false when the browser does not allow it. */
  const captureClipboard = async (showErrors) => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setClipboardHistory(previous => {
          if (previous.includes(text)) return previous;
          const updated = [text, ...previous].slice(0, 20);
          saveJSON('toolsapp_clipboard', updated);
          return updated;
        });
      }
      return true;
    } catch {
      if (showErrors) systemAlert('The browser did not allow access to the clipboard', 'warning');
      return false;
    }
  };

  const copyToClipboard = copyText;

  const clearClipboardHistory = () => {
    setClipboardHistory([]);
    localStorage.removeItem('toolsapp_clipboard');
  };

  const deleteRecording = (id) => {
    const recording = recordings.find(r => r.id === id);
    if (recording) URL.revokeObjectURL(recording.url);
    setRecordings(recordings.filter(r => r.id !== id));
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const pickColor = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    // The canvas can be shown smaller or larger than its own pixels.
    const { width, height } = canvasRef.current;
    const x = Math.min(width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * width));
    const y = Math.min(height - 1, Math.floor(((e.clientY - rect.top) / rect.height) * height));
    
    const ctx = canvasRef.current.getContext('2d');
    const imageData = ctx.getImageData(x, y, 1, 1);
    const pixel = imageData.data;
    
    const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
    
    setPickedColor(hex);
  };

  const saveColor = () => {
    if (!colorHistory.includes(pickedColor)) {
      const updated = [pickedColor, ...colorHistory].slice(0, 20);
      setColorHistory(updated);
      saveJSON('toolsapp_colors', updated);
    }
  };

  const saveNote = () => {
    if (!currentNote.trim()) return;
    const newNote = {
      id: Date.now(),
      text: currentNote,
      timestamp: new Date().toISOString()
    };
    const updated = [newNote, ...notes];
    setNotes(updated);
    saveJSON('toolsapp_notes', updated);
    setCurrentNote('');
  };

  const deleteNote = (id) => {
    const updated = notes.filter(n => n.id !== id);
    setNotes(updated);
    saveJSON('toolsapp_notes', updated);
  };

  return (
    <div className="toolsapp-container">
      <div className="toolsapp-header">
        <h2><FontAwesomeIcon icon={faScrewdriverWrench} /> Tools App</h2>
        <div className="toolsapp-tabs">
          <button 
            className={activeTab === 'screenshot' ? 'tab-active' : ''}
            onClick={() => setActiveTab('screenshot')}
          >
            <FontAwesomeIcon icon={faCamera} /> Screenshot
          </button>
          <button 
            className={activeTab === 'monitor' ? 'tab-active' : ''}
            onClick={() => setActiveTab('monitor')}
          >
            <FontAwesomeIcon icon={faChartBar} /> Monitor
          </button>
          <button 
            className={activeTab === 'clipboard' ? 'tab-active' : ''}
            onClick={() => setActiveTab('clipboard')}
          >
            <FontAwesomeIcon icon={faClipboard} /> Clipboard
          </button>
          <button 
            className={activeTab === 'recorder' ? 'tab-active' : ''}
            onClick={() => setActiveTab('recorder')}
          >
            <FontAwesomeIcon icon={faVideo} /> Recorder
          </button>
          <button 
            className={activeTab === 'colorpicker' ? 'tab-active' : ''}
            onClick={() => setActiveTab('colorpicker')}
          >
            <FontAwesomeIcon icon={faPalette} /> Colors
          </button>
          <button 
            className={activeTab === 'notes' ? 'tab-active' : ''}
            onClick={() => setActiveTab('notes')}
          >
            <FontAwesomeIcon icon={faPenToSquare} /> Notes
          </button>
        </div>
      </div>

      <div className="toolsapp-content">
        {activeTab === 'screenshot' && (
          <div className="tool-panel">
            <h3>Screenshot Tool</h3>
            <div className="screenshot-controls">
              <div className="mode-selector">
                <label>
                  <input 
                    type="radio" 
                    checked={screenshotMode === 'fullscreen'}
                    onChange={() => setScreenshotMode('fullscreen')}
                  />
                  Full Screen
                </label>
                <label>
                  <input 
                    type="radio" 
                    checked={screenshotMode === 'window'}
                    onChange={() => setScreenshotMode('window')}
                  />
                  Active Window
                </label>
                <label>
                  <input 
                    type="radio" 
                    checked={screenshotMode === 'area'}
                    onChange={() => setScreenshotMode('area')}
                  />
                  Select Area
                </label>
              </div>
              <button className="take-screenshot-btn" onClick={takeScreenshot}>
                <FontAwesomeIcon icon={faCamera} /> Take Screenshot
              </button>
            </div>
            {screenshotData && (
              <div className="screenshot-preview">
                {isCropping && <p>Drag over the picture to select an area.</p>}
                <div
                  className={`screenshot-picture ${isCropping ? 'is-cropping' : ''}`}
                  onPointerDown={startSelection}
                  onPointerMove={(e) => {
                    const to = getPicturePoint(e);
                    setSelection(current => current && { ...current, to });
                  }}
                  onPointerUp={cropScreenshot}
                >
                  <img src={screenshotData} alt="Screenshot" draggable={false} />
                  {selection && (
                    <div
                      className="screenshot-selection"
                      style={Object.fromEntries(
                        Object.entries(getSelectionBox(selection)).map(([key, share]) => [key, `${share * 100}%`])
                      )}
                    />
                  )}
                </div>
                <div className="screenshot-actions">
                  <button onClick={downloadScreenshot}><FontAwesomeIcon icon={faFloppyDisk} /> Download</button>
                  <button onClick={() => setScreenshotData(null)}><FontAwesomeIcon icon={faTrash} /> Clear</button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'monitor' && (
          <div className="tool-panel">
            <h3>System Monitor</h3>
            <p className="empty-message">A browser cannot read the real load: these numbers are simulated.</p>
            <div className="monitor-stats">
              <div className="stat-box">
                <h4>CPU Usage</h4>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${cpuUsage}%`, background: '#3b82f6' }}></div>
                </div>
                <span>{cpuUsage}%</span>
              </div>
              <div className="stat-box">
                <h4>Memory Usage</h4>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${memoryUsage}%`, background: '#10b981' }}></div>
                </div>
                <span>{memoryUsage}%</span>
              </div>
            </div>
            <div className="process-list">
              <h4>Active Processes ({processes.length})</h4>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Memory (MB)</th>
                    <th>CPU %</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map(proc => (
                    <tr key={proc.id}>
                      <td>{proc.name}</td>
                      <td>{proc.memory}</td>
                      <td>{proc.cpu}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'clipboard' && (
          <div className="tool-panel">
            <h3>Clipboard Manager</h3>
            <div className="clipboard-controls">
              <button onClick={() => captureClipboard(true)}><FontAwesomeIcon icon={faClipboard} /> Capture Current</button>
              <button onClick={clearClipboardHistory}><FontAwesomeIcon icon={faTrash} /> Clear All</button>
              <label>
                <input 
                  type="checkbox" 
                  checked={clipboardMonitor}
                  onChange={() => setClipboardMonitor(!clipboardMonitor)}
                />
                Auto-monitor
              </label>
            </div>
            <div className="clipboard-list">
              {clipboardHistory.length === 0 ? (
                <p className="empty-message">No clipboard history yet</p>
              ) : (
                clipboardHistory.map((item, idx) => (
                  <div key={idx} className="clipboard-item">
                    <div className="clipboard-text">{item}</div>
                    <button onClick={() => copyToClipboard(item)}><FontAwesomeIcon icon={faClipboard} /> Copy</button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'recorder' && (
          <div className="tool-panel">
            <h3>Screen Recorder</h3>
            <div className="recorder-controls">
              <div className="recording-display">
                {isRecording && (
                  <>
                    <div className="recording-indicator"><FontAwesomeIcon icon={faCircle} style={{color: '#ef4444'}} /> Recording</div>
                    <div className="recording-timer">{formatTime(recordingTime)}</div>
                  </>
                )}
              </div>
              <button 
                className={isRecording ? 'stop-btn' : 'record-btn'}
                onClick={isRecording ? stopRecording : startRecording}
              >
                {isRecording ? <><FontAwesomeIcon icon={faStop} /> Stop Recording</> : <><FontAwesomeIcon icon={faVideo} /> Start Recording</>}
              </button>
            </div>
            <div className="recordings-list">
              <h4>Saved Recordings ({recordings.length})</h4>
              {recordings.map(rec => (
                <div key={rec.id} className="recording-item">
                  <div className="recording-info">
                    <h5>{rec.name}</h5>
                    <p>Duration: {formatTime(rec.duration)}</p>
                    <p className="timestamp">{new Date(rec.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="recording-actions">
                    <button onClick={() => playRecording(rec.url)}><FontAwesomeIcon icon={faPlay} /> Play</button>
                    <button onClick={() => deleteRecording(rec.id)}><FontAwesomeIcon icon={faTrash} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'colorpicker' && (
          <div className="tool-panel">
            <h3>Color Picker</h3>
            <div className="color-picker-section">
              <canvas 
                ref={canvasRef}
                width={400}
                height={300}
                className="color-canvas"
                onClick={pickColor}
              />
              <div className="color-display">
                <div 
                  className="color-preview"
                  style={{ background: pickedColor }}
                ></div>
                <div className="color-info">
                  <input 
                    type="text" 
                    value={pickedColor}
                    readOnly
                    className="color-hex"
                  />
                  <button onClick={saveColor}><FontAwesomeIcon icon={faFloppyDisk} /> Save</button>
                  <button onClick={() => copyText(pickedColor)}>
                    <FontAwesomeIcon icon={faClipboard} /> Copy
                  </button>
                </div>
              </div>
            </div>
            <div className="color-history">
              <h4>Color History</h4>
              <div className="color-swatches">
                {colorHistory.map((color, idx) => (
                  <div 
                    key={idx}
                    className="color-swatch"
                    style={{ background: color }}
                    onClick={() => setPickedColor(color)}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="tool-panel">
            <h3>Quick Notes</h3>
            <div className="notes-input">
              <textarea
                value={currentNote}
                onChange={(e) => setCurrentNote(e.target.value)}
                placeholder="Type your quick note here..."
                rows={4}
              />
              <button onClick={saveNote}><FontAwesomeIcon icon={faFloppyDisk} /> Save Note</button>
            </div>
            <div className="notes-list">
              {notes.map(note => (
                <div key={note.id} className="note-item">
                  <p>{note.text}</p>
                  <div className="note-meta">
                    <span>{new Date(note.timestamp).toLocaleString()}</span>
                    <button onClick={() => deleteNote(note.id)}><FontAwesomeIcon icon={faTrash} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ToolsApp;
