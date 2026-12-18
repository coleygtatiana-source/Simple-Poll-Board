const { useState, useEffect } = React;

// ---------- Provided helpers ----------
// Calls the API and returns the parsed JSON. Throws an Error (with the server's
// message when there is one) if the response status is not 2xx.
async function api(url, options) {
  const res = await fetch(url, options);
  let data = null;
  try {
    data = await res.json();
  } catch (err) {
    // response had no JSON body
  }
  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

// Sends `body` as JSON with POST and returns the parsed JSON response.
function postJson(url, body) {
  return api(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// ---------- Poll model ----------
function Poll(id, question, vote = 0, options = []) {
  this.id = id;
  this.question = question;
  this.options = options.map((opt, idx) =>
    typeof opt === 'string'
      ? { id: `${id}-opt-${idx}`, label: opt, votes: 0 }
      : {
          id: opt.id ?? `${id}-opt-${idx}`,
          label: opt.label ?? '',
          votes: opt.votes ?? 0,
        }
  );
  this.vote = this.options.reduce((sum, opt) => sum + opt.votes, 0) || vote;
}

const initialPolls = [];

// ---------- Components ----------
function PollCard({ poll, isSelected, onSelect }) {
  return (
    <div className="poll-card">
      <h3>{poll.question}</h3>
      {poll.options.map((opt) => (
        <label key={opt.id}>
          <input
            type="radio"
            name={`poll-${poll.id}`}
            value={opt.id}
            checked={isSelected === opt.id}
            onChange={() => onSelect(poll.id, opt.id)}
          />{' '}
          {opt.label} ({opt.votes})
        </label>
      ))}
    </div>
  );
}

function PollForm({ onAddPoll }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([
    { id: crypto.randomUUID(), value: '' },
    { id: crypto.randomUUID(), value: '' },
  ]);

  function handleChange(e) {
    setQuestion(e.target.value);
  }

  function handleAddOption() {
    setOptions((prev) => [...prev, { id: crypto.randomUUID(), value: '' }]);
  }

  function handleOptionChange(id, value) {
    setOptions((prev) =>
      prev.map((opt) => (opt.id === id ? { ...opt, value } : opt))
    );
  }

  function handleRemoveOption(id) {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((opt) => opt.id !== id));
  }

  function onCreated(e) {
    e.preventDefault();
    const cleanedOptions = options
      .map((opt) => opt.value.trim())
      .filter(Boolean);

    if (!question.trim() || cleanedOptions.length < 2) return;
    onAddPoll(question.trim(), cleanedOptions);
    setQuestion('');
    setOptions([
      { id: crypto.randomUUID(), value: '' },
      { id: crypto.randomUUID(), value: '' },
    ]);
  }

  return (
    <form onSubmit={onCreated} className="poll-form">
      <label>
        <h2>Question</h2>
        <input type="text" value={question} onChange={handleChange} />
      </label>
      <h2>Options</h2>
      <div>
        {options.map((option, index) => (
          <div key={option.id} className="poll-option-row">
            <input
              type="text"
              placeholder={`Option ${index + 1}`}
              value={option.value}
              onChange={(e) => handleOptionChange(option.id, e.target.value)}
            />
            <button
              type="button"
              onClick={() => handleRemoveOption(option.id)}
              disabled={options.length <= 2}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div>
        <button type="button" onClick={handleAddOption}>
          Add option
        </button>
        <button type="submit">Create poll</button>
      </div>
    </form>
  );
}

function PollList({ polls = [], onVote }) {
  const [selectedByPoll, setSelectedByPoll] = useState({});

  const handleSelectOption = (pollId, optionId) => {
    setSelectedByPoll((prev) => ({ ...prev, [pollId]: optionId }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const selections = Object.entries(selectedByPoll);
    if (selections.length === 0) return;

    selections.forEach(([pollId, optionId]) => {
      onVote(pollId, optionId);
    });
  };

  if (polls.length === 0) {
    return <p>No polls yet. Create one above</p>;
  }

  return (
    <form onSubmit={handleSubmit}>
      {polls.map((poll) => (
        <PollCard
          key={poll.id}
          poll={poll}
          isSelected={selectedByPoll[poll.id] ?? null}
          onSelect={handleSelectOption}
        />
      ))}
      <button type="submit">Submit Vote</button>
    </form>
  );
}

function ResultBar({ label, votes, totalVotes }) {
  const percentage =
    totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

  return (
    <div style={{ marginBottom: '14px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '6px',
        }}
      >
        <span>{label}</span>
        <span>
          {votes} ({percentage}%)
        </span>
      </div>

      <div
        style={{
          width: '100%',
          height: '10px',
          backgroundColor: '#e5e7eb',
          borderRadius: '9999px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${percentage}%`,
            height: '100%',
            backgroundColor: '#2563eb',
            borderRadius: '9999px',
            transition: 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
}

function PollResults({ polls = [], title = 'Poll Results' }) {
  const totalVotes = polls.reduce((sum, poll) => sum + poll.vote, 0);

  return (
    <div className="result">
      <h2>{title}</h2>

      {polls.length === 0 && <p>No results to display yet.</p>}

      {polls.map((poll) => {
        const pollTotalVotes = poll.options.reduce(
          (sum, opt) => sum + opt.votes,
          0
        );

        return (
          <div key={poll.id}>
            <h3>{poll.question}</h3>

            {poll.options.map((opt) => (
              <ResultBar
                key={opt.id}
                label={opt.label}
                votes={opt.votes}
                totalVotes={pollTotalVotes}
              />
            ))}

            <div>Poll total votes: {pollTotalVotes}</div>
          </div>
        );
      })}
    </div>
  );
}

function App() {
  const [polls, setPolls] = useState(initialPolls);
  const [total, setTotal] = useState(0);

  const handleAddPoll = (question, optionLabels) => {
    const newId = crypto.randomUUID();
    const newPoll = new Poll(newId, question, 0, optionLabels);
    setPolls((prev) => [...prev, newPoll]);
  };

  const handleVote = (pollId, optionId) => {
    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== pollId) return poll;

        const updatedOptions = poll.options.map((opt) =>
          opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
        );
        return new Poll(poll.id, poll.question, 0, updatedOptions);
      })
    );

    setTotal((prev) => prev + 1);
  };

  return (
    <div>
      <h1>Poll Board</h1>
      <PollForm onAddPoll={handleAddPoll} />
      <PollList polls={polls} onVote={handleVote} />
      <PollResults polls={polls} title="Poll Results" />
      <h3>Total Votes: {total}</h3>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);