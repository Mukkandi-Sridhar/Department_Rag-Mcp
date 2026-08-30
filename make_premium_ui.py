import re

with open("frontend/rag_admin.html", "r") as f:
    content = f.read()

new_styles = """
    :root {
      --primary-glow: rgba(16, 163, 127, 0.15);
      --primary-border: rgba(16, 163, 127, 0.4);
      --glass-bg: rgba(20, 20, 25, 0.4);
      --glass-border: rgba(255, 255, 255, 0.08);
      --text-muted: rgba(255, 255, 255, 0.6);
      --accent: #10a37f;
      --accent-hover: #16c89c;
    }

    body {
      background: radial-gradient(circle at 50% -20%, #1e1e2f 0%, #0d0d14 100%);
      color: #ececec;
      font-family: 'Inter', sans-serif;
    }

    button, input, select {
      font: inherit;
    }

    .rag-admin-main {
      overflow: auto;
      overflow-x: hidden;
      background: transparent;
    }

    .rag-admin-page {
      width: 100%;
      max-width: 1320px;
      margin: 0 auto;
      padding: 32px 24px 64px;
      box-sizing: border-box;
      animation: fadeIn 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(15px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .rag-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }

    .rag-title-row h1 {
      margin: 0;
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.02em;
      background: linear-gradient(90deg, #fff, #a1a1aa);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .rag-title-row p {
      margin: 6px 0 0;
      color: var(--text-muted);
      font-size: 14px;
    }

    .rag-tabs {
      display: flex;
      gap: 12px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--glass-border);
      padding-bottom: 12px;
    }

    .rag-tab {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 14px;
      font-weight: 500;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
      position: relative;
    }

    .rag-tab:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.05);
    }

    .rag-tab.active {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .rag-tab.active::after {
      content: '';
      position: absolute;
      bottom: -13px;
      left: 10%;
      width: 80%;
      height: 2px;
      background: var(--accent);
      border-radius: 2px;
      box-shadow: 0 -2px 10px var(--accent);
    }

    .rag-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .rag-kpi-card, .rag-panel {
      background: var(--glass-bg);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--glass-border);
      border-radius: 16px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
    }

    .rag-kpi-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .rag-kpi-card:hover, .rag-panel:hover {
      transform: translateY(-3px);
      border-color: var(--primary-border);
      box-shadow: 0 12px 40px var(--primary-glow);
    }

    .rag-kpi-card span, .rag-kpi-card small {
      color: var(--text-muted);
      font-size: 13px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .rag-kpi-card strong {
      font-size: 36px;
      font-weight: 700;
      color: #fff;
      line-height: 1;
      background: linear-gradient(135deg, #fff, #a1a1aa);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .rag-panel {
      padding: 24px;
      margin-bottom: 24px;
    }

    .rag-panel h2, .rag-panel h3 {
      margin: 0 0 20px;
      font-size: 18px;
      font-weight: 600;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .rag-panel h2::before {
      content: '';
      display: inline-block;
      width: 4px;
      height: 18px;
      background: var(--accent);
      border-radius: 2px;
    }

    .rag-toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 20px;
      align-items: center;
    }

    .rag-filter-group {
      display: flex;
      gap: 8px;
      background: rgba(0,0,0,0.2);
      padding: 4px;
      border-radius: 10px;
      border: 1px solid var(--glass-border);
    }

    .rag-btn, .rag-filter-group button {
      background: rgba(255,255,255,0.03);
      border: 1px solid var(--glass-border);
      color: var(--text-muted);
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .rag-btn:hover, .rag-filter-group button:hover {
      background: rgba(255,255,255,0.1);
      color: #fff;
    }

    .rag-btn.active, .rag-filter-group button.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
      box-shadow: 0 0 12px var(--primary-glow);
    }

    .rag-input, .rag-select {
      background: rgba(0,0,0,0.2);
      border: 1px solid var(--glass-border);
      color: #fff;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 14px;
      min-width: 240px;
      transition: all 0.2s;
    }

    .rag-input:focus, .rag-select:focus {
      outline: none;
      border-color: var(--accent);
      background: rgba(0,0,0,0.4);
      box-shadow: 0 0 0 3px var(--primary-glow);
    }

    .rag-table-wrap {
      overflow-x: auto;
      border-radius: 12px;
      border: 1px solid var(--glass-border);
      background: rgba(0,0,0,0.1);
    }

    .rag-table {
      width: 100%;
      min-width: 800px;
      border-collapse: collapse;
    }

    .rag-table th {
      background: rgba(255, 255, 255, 0.03);
      color: var(--text-muted);
      padding: 14px 16px;
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 1px solid var(--glass-border);
    }

    .rag-table td {
      padding: 16px;
      color: #e4e4e7;
      font-size: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.03);
      vertical-align: middle;
      transition: background 0.2s;
    }

    .rag-table tbody tr:hover td {
      background: rgba(255, 255, 255, 0.03);
    }

    .rag-table tbody tr:last-child td {
      border-bottom: none;
    }

    .rag-pill {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--glass-border);
    }

    .rag-pill.student, .rag-pill.success {
      color: #34d399;
      background: rgba(52, 211, 153, 0.1);
      border-color: rgba(52, 211, 153, 0.2);
    }

    .rag-pill.faculty {
      color: #a78bfa;
      background: rgba(167, 139, 250, 0.1);
      border-color: rgba(167, 139, 250, 0.2);
    }

    .rag-pill.error {
      color: #f87171;
      background: rgba(248, 113, 113, 0.1);
      border-color: rgba(248, 113, 113, 0.2);
    }

    .chunk-cell {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .progress-track {
      flex: 1;
      height: 6px;
      background: rgba(255,255,255,0.1);
      border-radius: 4px;
      overflow: hidden;
    }

    .progress-track span {
      display: block;
      height: 100%;
      background: linear-gradient(90deg, var(--accent), var(--accent-hover));
      border-radius: 4px;
      transition: width 0.4s ease;
    }
    
    .mini-bar {
      width: 60px;
      height: 6px;
      background: rgba(255,255,255,0.1);
      border-radius: 4px;
      overflow: hidden;
    }
    .mini-bar span {
      display: block;
      height: 100%;
      background: var(--accent);
      border-radius: 4px;
    }

    .dropzone {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 220px;
      border: 2px dashed var(--glass-border);
      border-radius: 12px;
      background: rgba(0,0,0,0.15);
      color: var(--text-muted);
      cursor: pointer;
      padding: 32px;
      transition: all 0.3s;
    }

    .dropzone:hover, .dropzone.dragging {
      border-color: var(--accent);
      background: rgba(16, 163, 127, 0.05);
      color: #fff;
    }

    .dropzone strong {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 8px;
      display: block;
    }
    
    .dropzone p {
      font-size: 14px;
    }

    .rag-grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 24px;
    }
    
    .rag-grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 24px;
    }

    .rag-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .rag-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: rgba(255,255,255,0.02);
      border-radius: 8px;
      margin-bottom: 8px;
      border: 1px solid transparent;
      transition: all 0.2s;
    }

    .rag-list li:hover {
      background: rgba(255,255,255,0.05);
      border-color: var(--glass-border);
      transform: translateX(4px);
    }

    .trace-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: 500px;
      overflow-y: auto;
      padding-right: 8px;
    }

    .trace-row {
      display: grid;
      grid-template-columns: auto 1fr auto auto auto;
      align-items: center;
      gap: 16px;
      padding: 16px;
      background: rgba(255,255,255,0.03);
      border: 1px solid var(--glass-border);
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .trace-row:hover {
      background: rgba(255,255,255,0.06);
      border-color: var(--primary-border);
      box-shadow: 0 4px 20px var(--primary-glow);
    }

    .trace-row strong {
      color: #fff;
      font-size: 15px;
      display: block;
    }

    .trace-row small {
      color: var(--text-muted);
      font-size: 12px;
    }

    .trace-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #14b8a6;
      box-shadow: 0 0 8px #14b8a6;
    }

    .trace-dot.rag { background: #3b82f6; box-shadow: 0 0 8px #3b82f6; }
    .trace-dot.admin { background: #a855f7; box-shadow: 0 0 8px #a855f7; }
    .trace-dot.error { background: #ef4444; box-shadow: 0 0 8px #ef4444; }

    .detail-modal {
      position: fixed;
      inset: 0;
      z-index: 999;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0,0,0,0.6);
      backdrop-filter: blur(8px);
      padding: 24px;
      animation: fadeIn 0.3s ease;
    }

    .detail-card {
      width: 100%;
      max-width: 800px;
      max-height: 90vh;
      background: #181820;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.5);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .detail-card header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid var(--glass-border);
      background: rgba(255,255,255,0.02);
    }

    .detail-card h2 {
      margin: 0;
      font-size: 18px;
      color: #fff;
    }

    .detail-card button {
      background: rgba(255,255,255,0.05);
      border: none;
      color: #fff;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }

    .detail-card button:hover {
      background: #ef4444;
    }

    .detail-body {
      padding: 24px;
      overflow-y: auto;
    }

    .detail-body pre {
      background: rgba(0,0,0,0.3);
      padding: 16px;
      border-radius: 12px;
      border: 1px solid var(--glass-border);
      color: #a78bfa;
      font-family: monospace;
      font-size: 13px;
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }

    .detail-grid div {
      background: rgba(255,255,255,0.03);
      padding: 16px;
      border-radius: 12px;
      border: 1px solid var(--glass-border);
    }

    .detail-grid span {
      display: block;
      color: var(--text-muted);
      font-size: 12px;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .detail-grid strong {
      color: #fff;
      font-size: 15px;
    }

    [hidden] {
      display: none !important;
    }

    .rag-status {
      margin-top: 16px;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid var(--glass-border);
      background: rgba(255,255,255,0.05);
      font-size: 14px;
    }
    
    .rag-status[data-tone="success"] { border-color: var(--accent); color: var(--accent); background: rgba(16,163,127,0.1); }
    .rag-status[data-tone="error"] { border-color: #ef4444; color: #ef4444; background: rgba(239,68,68,0.1); }
"""

new_content = re.sub(r'<style>.*?</style>', f'<style>{new_styles}</style>', content, flags=re.DOTALL)

with open("frontend/rag_admin.html", "w") as f:
    f.write(new_content)

