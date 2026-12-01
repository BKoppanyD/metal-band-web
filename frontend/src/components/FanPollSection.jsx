import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Flame, ListMusic, Vote } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getPoll, votePoll } from '../services/api';

const LOCAL_VOTE_KEY = 'ashen_veil_poll_voted_id';

function FanPollSection() {
  const { lang, t } = useLanguage();
  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', key: '' });
  const [localVotedId, setLocalVotedId] = useState(() => {
    const saved = localStorage.getItem(LOCAL_VOTE_KEY);
    return saved ? Number(saved) : null;
  });

  useEffect(() => {
    let active = true;
    async function loadPoll() {
      try {
        setLoading(true);
        const data = await getPoll();
        if (!active) return;
        setPoll(data);
        if (!data.has_voted && data.total_votes === 0) {
          localStorage.removeItem(LOCAL_VOTE_KEY);
          setLocalVotedId(null);
        } else if (data.has_voted && data.voted_option_id) {
          localStorage.setItem(LOCAL_VOTE_KEY, String(data.voted_option_id));
          setLocalVotedId(data.voted_option_id);
        }
      } catch (err) {
        if (active) setFeedback({ type: 'error', key: 'poll.error' });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPoll();
    return () => { active = false; };
  }, []);

  const hasVoted = Boolean(poll?.has_voted) || localVotedId !== null;
  const activeVotedId = poll?.voted_option_id || localVotedId;

  const handleVote = async (optionId) => {
    if (hasVoted || votingId) return;
    setFeedback({ type: '', key: '' });
    try {
      setVotingId(optionId);
      const response = await votePoll(optionId);
      setPoll(response.poll);
      localStorage.setItem(LOCAL_VOTE_KEY, String(optionId));
      setLocalVotedId(optionId);
      setFeedback({ type: 'success', key: 'poll.voteSuccess' });
    } catch (err) {
      if (err.response?.status === 409) {
        localStorage.setItem(LOCAL_VOTE_KEY, String(optionId));
        setLocalVotedId(optionId);
        setFeedback({ type: 'error', key: 'poll.alreadyVoted' });
      } else {
        setFeedback({ type: 'error', key: 'poll.voteError' });
      }
    } finally {
      setVotingId(null);
    }
  };

  const questionText =
    lang === 'en' ? poll?.question_en || poll?.question_hu : poll?.question_hu || poll?.question_en;

  return (
    <section id="szavazas" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('poll.eyebrow')}</span>
          <h2 className="section-title">{t('poll.title')}</h2>
          <p className="section-description">{t('poll.description')}</p>
        </div>

        {loading && <div className="state-box">{t('poll.loading')}</div>}

        {!loading && poll && (
          <div className="poll-card">
            <div className="poll-card-header">
              <div className="poll-question-wrap">
                <ListMusic size={22} className="accent-text" />
                <h3 className="poll-question-title">{questionText}</h3>
              </div>

              <div className="poll-total-pill">
                <Flame size={15} className="accent-text" />
                <span>{poll.total_votes} {t('poll.totalVotes')}</span>
              </div>
            </div>

            {feedback.key && (
              <div className={`form-feedback ${feedback.type === 'success' ? 'feedback-success' : 'feedback-error'}`}>
                {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <span>{t(feedback.key)}</span>
              </div>
            )}

            {poll.options.length === 0 ? (
              <div className="state-box">{t('poll.empty')}</div>
            ) : (
              <div className="poll-options-list">
                {poll.options.map((option) => {
                  const votes = Number(option.votes_count || 0);
                  const pct = poll.total_votes > 0 ? Math.round((votes / poll.total_votes) * 100) : 0;
                  const isMyChoice = activeVotedId === option.id;

                  return (
                    <div key={option.id} className={`poll-option-item ${isMyChoice ? 'poll-option-chosen' : ''}`}>
                      <div className="poll-progress-fill" style={{ width: `${pct}%` }} aria-hidden="true" />
                      <div className="poll-option-content">
                        <div className="poll-option-info">
                          <div className="poll-song-row">
                            <strong className="poll-song-title">{option.song_title}</strong>
                            {isMyChoice && (
                              <span className="poll-chosen-badge">
                                <CheckCircle2 size={13} />
                                <span>{t('poll.yourVote')}</span>
                              </span>
                            )}
                          </div>
                          {option.album_label && <span className="poll-album-label">{option.album_label}</span>}
                        </div>

                        <div className="poll-option-right">
                          <div className="poll-percent-block">
                            <strong className="poll-percent-value">{pct}%</strong>
                            <span className="poll-votes-sub">{votes} {t('poll.votesShort')}</span>
                          </div>

                          {!hasVoted && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={votingId !== null}
                              onClick={() => handleVote(option.id)}
                            >
                              <Vote size={15} />
                              <span>{votingId === option.id ? '...' : t('poll.voteBtn')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasVoted && <p className="poll-footer-note">{t('poll.footerNote')}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

export default FanPollSection;