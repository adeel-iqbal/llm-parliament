import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './Stage2.css';

const PROVIDER_COLORS = {
  openai: '#10a37f',
  google: '#4285f4',
  anthropic: '#d4a574',
  'x-ai': '#1da1f2',
};

function getProviderColor(model) {
  const provider = model.split('/')[0];
  return PROVIDER_COLORS[provider] || '#6c7cff';
}

function deAnonymizeText(text, labelToModel) {
  if (!labelToModel) return text;

  let result = text;
  Object.entries(labelToModel).forEach(([label, model]) => {
    const modelShortName = model.split('/')[1] || model;
    result = result.replace(new RegExp(label, 'g'), `**${modelShortName}**`);
  });
  return result;
}

export default function Stage2({ rankings, labelToModel, aggregateRankings }) {
  const [activeTab, setActiveTab] = useState(0);

  if (!rankings || rankings.length === 0) {
    return null;
  }

  return (
    <div className="stage stage2 fade-in">
      <h3 className="stage-title">
        <span className="stage-icon">⚖️</span>
        Peer Review
      </h3>

      <p className="stage-description">
        Each model evaluated all responses (anonymized as Response A, B, C, etc.) and provided rankings.
        Model names shown in <strong>bold</strong> are for readability — original evaluation used anonymous labels.
      </p>

      {aggregateRankings && aggregateRankings.length > 0 && (
        <div className="aggregate-rankings">
          <h4 className="aggregate-title">Aggregate Rankings</h4>
          <div className="aggregate-list">
            {aggregateRankings.map((agg, index) => {
              const shortName = agg.model.split('/')[1] || agg.model;
              return (
                <div key={index} className="aggregate-item">
                  <span className={`rank-badge rank-${index + 1}`}>
                    {index + 1}
                  </span>
                  <span className="rank-model">
                    <span
                      className="rank-dot"
                      style={{ background: getProviderColor(agg.model) }}
                    />
                    {shortName}
                  </span>
                  <span className="rank-score">
                    {agg.average_rank.toFixed(2)} avg
                  </span>
                  <span className="rank-count">
                    {agg.rankings_count} votes
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <h4 className="evaluations-title">Raw Evaluations</h4>

      <div className="tabs">
        {rankings.map((rank, index) => {
          const shortName = rank.model.split('/')[1] || rank.model;
          return (
            <button
              key={index}
              className={`tab ${activeTab === index ? 'active' : ''}`}
              onClick={() => setActiveTab(index)}
            >
              <span
                className="tab-dot"
                style={{ background: getProviderColor(rank.model) }}
              />
              {shortName}
            </button>
          );
        })}
      </div>

      <div className="tab-content">
        <div className="ranking-model">
          <span
            className="model-dot"
            style={{ background: getProviderColor(rankings[activeTab].model) }}
          />
          {rankings[activeTab].model}
        </div>
        <div className="ranking-content markdown-content">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {deAnonymizeText(rankings[activeTab].ranking, labelToModel)}
          </ReactMarkdown>
        </div>

        {rankings[activeTab].parsed_ranking &&
         rankings[activeTab].parsed_ranking.length > 0 && (
          <div className="parsed-ranking">
            <strong>Extracted Ranking:</strong>
            <ol>
              {rankings[activeTab].parsed_ranking.map((label, i) => (
                <li key={i}>
                  {labelToModel && labelToModel[label]
                    ? labelToModel[label].split('/')[1] || labelToModel[label]
                    : label}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
