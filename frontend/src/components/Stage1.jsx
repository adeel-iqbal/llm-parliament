import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './Stage1.css';

const PROVIDER_COLORS = {
  openai: '#10a37f',
  google: '#4285f4',
  anthropic: '#d4a574',
  'x-ai': '#1da1f2',
};

function getProviderInfo(model) {
  const provider = model.split('/')[0];
  const shortName = model.split('/')[1] || model;
  return {
    provider,
    shortName,
    color: PROVIDER_COLORS[provider] || '#6c7cff',
  };
}

export default function Stage1({ responses }) {
  const [activeTab, setActiveTab] = useState(0);

  if (!responses || responses.length === 0) {
    return null;
  }

  return (
    <div className="stage stage1 fade-in">
      <h3 className="stage-title">
        <span className="stage-icon">💬</span>
        First Opinions
      </h3>

      <div className="tabs">
        {responses.map((resp, index) => {
          const info = getProviderInfo(resp.model);
          return (
            <button
              key={index}
              className={`tab ${activeTab === index ? 'active' : ''}`}
              onClick={() => setActiveTab(index)}
            >
              <span className="tab-dot" style={{ background: info.color }} />
              {info.shortName}
              {resp.search_queries?.length > 0 && <span className="search-badge" title="Used web search">🔍</span>}
            </button>
          );
        })}
      </div>

      <div className="tab-content">
        <div className="model-name">
          <span
            className="model-dot"
            style={{ background: getProviderInfo(responses[activeTab].model).color }}
          />
          {responses[activeTab].model}
        </div>
        {responses[activeTab].search_queries?.length > 0 && (
          <div className="search-queries">
            <div className="search-queries-label">🔍 Web searches performed:</div>
            <div className="search-queries-list">
              {responses[activeTab].search_queries.map((query, i) => (
                <span key={i} className="search-query-chip">{query}</span>
              ))}
            </div>
          </div>
        )}
        <div className="response-text markdown-content">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{responses[activeTab].response}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
