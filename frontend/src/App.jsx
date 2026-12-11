import { useState, useEffect } from "react";
import "./App.css";

const API = "http://localhost:5000";

const states = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam",
  "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi",
  "Chandigarh", "Puducherry", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep",
  "Andaman and Nicobar Islands",
  "Dadra and Nagar Haveli and Daman and Diu"
];

function App() {
  const [schemes, setSchemes] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [results, setResults] = useState([]);
  const [checking, setChecking] = useState(false);
  const [eligibilityMessage, setEligibilityMessage] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! Welcome to SevaSetu AI. How can I help you?"
    }
  ]);

  const [profile, setProfile] = useState({
    age: "",
    state: "",
    income: "",
    occupation: "",
    education: ""
  });

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${API}/schemes?page=${page}&limit=12&search=${encodeURIComponent(search)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch schemes");
        }

        const data = await response.json();

        setSchemes(data.schemes || []);
        setTotalPages(data.totalPages || 0);
        setTotal(data.total || 0);

      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to connect to backend");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search]);

  const updateProfile = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value
    });
  };

  const checkEligibility = async () => {
    if (checking) return;

    setResults([]);
    setEligibilityMessage("");

    if (Object.values(profile).some(value => value === "")) {
      setEligibilityMessage("Please fill all details");
      return;
    }

    if (Number(profile.age) < 0 || Number(profile.income) < 0) {
      setEligibilityMessage("Enter valid age and income");
      return;
    }

    setChecking(true);

    try {
      const response = await fetch(`${API}/check-eligibility`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(profile)
      });

      const data = await response.json();

      if (!response.ok) {
        setEligibilityMessage(data.message || "Request failed");
        return;
      }

      setResults(data.schemes || []);
      setEligibilityMessage(data.message);

    } catch (error) {
      setEligibilityMessage("Backend connection failed");
    } finally {
      setChecking(false);
    }
  };

  const viewDetails = async (id) => {
    if (detailsLoading) return;

    setDetailsLoading(true);

    try {
      const response = await fetch(`${API}/schemes/${id}`);

      if (!response.ok) {
        throw new Error("Failed to fetch details");
      }

      const data = await response.json();
      setSelectedScheme(data);

    } catch (error) {
      alert("Unable to load scheme details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const sendMessage = async () => {
    const text = chatInput.trim();

    if (!text || chatLoading) return;

    setMessages(prev => [
      ...prev,
      { sender: "user", text }
    ]);

    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch(`${API}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: text })
      });

      if (!response.ok) {
        throw new Error("Chat request failed");
      }

      const data = await response.json();

      setMessages(prev => [
        ...prev,
        { sender: "bot", text: data.reply }
      ]);

    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          sender: "bot",
          text: "Unable to connect to the backend."
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div>
      <nav className="navbar">
        <h2>SevaSetu AI</h2>

        <div>
          <a href="#home">Home</a>
          <a href="#schemes">Schemes</a>
          <a href="#eligibility">Eligibility</a>
          <a href="#chat">AI Assistant</a>
          <a href="#about">About</a>
        </div>
      </nav>

      <section className="hero" id="home">
        <h1>Welcome to SevaSetu AI</h1>

        <p>
          Your AI-Powered Government Scheme & Benefit Assistant
        </p>

        <a href="#eligibility" className="btn">
          Find My Schemes
        </a>
      </section>

      <section className="profile-section" id="eligibility">

        <h2>Find Schemes For You</h2>

        <p>
          Enter your details to discover relevant government schemes.
        </p>

        <div className="profile-form">

          <input
            type="number"
            name="age"
            placeholder="Enter your age"
            min="0"
            value={profile.age}
            onChange={updateProfile}
          />

          <select
            name="state"
            value={profile.state}
            onChange={updateProfile}
          >
            <option value="">Select State</option>

            {states.map(state => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>

          <input
            type="number"
            name="income"
            placeholder="Annual family income (₹)"
            min="0"
            value={profile.income}
            onChange={updateProfile}
          />

          <select
            name="occupation"
            value={profile.occupation}
            onChange={updateProfile}
          >
            <option value="">Select Occupation</option>
            <option value="Student">Student</option>
            <option value="Farmer">Farmer</option>
            <option value="Employed">Employed</option>
            <option value="Unemployed">Unemployed</option>
            <option value="Retired">Retired</option>
          </select>

          <select
            name="education"
            value={profile.education}
            onChange={updateProfile}
          >
            <option value="">Select Education</option>
            <option value="10th">10th</option>
            <option value="12th">12th</option>
            <option value="Graduate">Graduate</option>
            <option value="Postgraduate">Postgraduate</option>
            <option value="Other">Other</option>
          </select>

          <button
            onClick={checkEligibility}
            disabled={checking}
          >
            {checking ? "Finding schemes..." : "Find My Schemes"}
          </button>

        </div>

        {eligibilityMessage && (
          <p>{eligibilityMessage}</p>
        )}

        <div className="eligibility-results">

          {results.length > 0 && (
            <h2>Recommended Schemes For You</h2>
          )}

          {results.map(scheme => (
            <div className="result-card" key={scheme._id}>

              <h3>{scheme.name}</h3>

              <span className="level-tag">
                {scheme.level || "Government Scheme"}
              </span>

              <p>{scheme.description}</p>

              <p>
                <strong>Category: </strong>
                {scheme.category}
              </p>

              <button
                className="details-btn"
                onClick={() => viewDetails(scheme._id)}
                disabled={detailsLoading}
              >
                View Details
              </button>

            </div>
          ))}

        </div>

        {results.length > 0 && (
          <p className="eligibility-note">
            These are suggested schemes. Review the eligibility
            requirements before applying.
          </p>
        )}

      </section>

      <section className="schemes" id="schemes">

        <h2>Explore Government Schemes</h2>

        <input
          type="text"
          placeholder="Search schemes, categories or tags..."
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        {loading && <p>Loading schemes...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && (
          <>
            <p className="scheme-count">
              {total} schemes found
            </p>

            {schemes.length === 0 && (
              <p>No matching schemes found.</p>
            )}

            <div className="scheme-container">

              {schemes.map(scheme => (
                <div className="scheme-card" key={scheme._id}>

                  <h3>{scheme.name}</h3>

                  <span className="level-tag">
                    {scheme.level || "Government Scheme"}
                  </span>

                  <p>{scheme.category}</p>

                  <button
                    className="details-btn"
                    onClick={() => viewDetails(scheme._id)}
                    disabled={detailsLoading}
                  >
                    View Details
                  </button>

                </div>
              ))}

            </div>

            {totalPages > 1 && (
              <div className="pagination">

                <button
                  disabled={page === 1}
                  onClick={() => setPage(prev => prev - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {page} of {totalPages}
                </span>

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(prev => prev + 1)}
                >
                  Next
                </button>

              </div>
            )}
          </>
        )}

      </section>

      <section className="chat-section" id="chat">

        <h2>SevaSetu AI Assistant</h2>

        <p>Ask questions about government schemes and benefits.</p>

        <div className="chat-container">

          <div className="chat-header">
            SevaSetu AI Chatbot
          </div>

          <div className="chat-messages">

            {messages.map((msg, index) => (
              <div
                key={index}
                className={
                  msg.sender === "user"
                    ? "message user-message"
                    : "message bot-message"
                }
                style={{ whiteSpace: "pre-wrap" }}
              >
                {msg.text}
              </div>
            ))}

            {chatLoading && (
              <div className="message bot-message">
                Searching government schemes...
              </div>
            )}

          </div>

          <div className="chat-input">

            <input
              type="text"
              placeholder="Ask about government schemes..."
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") sendMessage();
              }}
            />

            <button
              onClick={sendMessage}
              disabled={chatLoading}
            >
              Send
            </button>

          </div>

        </div>

      </section>

      <section className="about" id="about">

        <h2>About SevaSetu AI</h2>

        <p>
          SevaSetu AI helps citizens discover government schemes,
          understand eligibility requirements, explore benefits
          and access application procedures.
        </p>

        <p>
          Our platform uses a structured government scheme dataset
          and profile-based recommendations to simplify scheme discovery.
        </p>

        <p>
          Dataset: Indian Government Schemes by jainamgada45.
          Scheme information may change over time.
        </p>

      </section>

      <footer>
        <p>
          © 2026 SevaSetu AI | Government Benefit Assistant
        </p>
      </footer>

      {detailsLoading && (
        <div className="loading-overlay">
          Loading scheme details...
        </div>
      )}

      {selectedScheme && (
        <div className="modal-overlay">

          <div className="scheme-modal">

            <button
              className="close-btn"
              onClick={() => setSelectedScheme(null)}
            >
              ×
            </button>

            <h2>{selectedScheme.name}</h2>

            <span className="level-tag">
              {selectedScheme.level}
            </span>

            <p>
              <strong>Category: </strong>
              {selectedScheme.category}
            </p>

            {[
              ["About Scheme", selectedScheme.description],
              ["Benefits", selectedScheme.benefits],
              ["Eligibility Requirements", selectedScheme.eligibility],
              ["Application Process", selectedScheme.application]
            ].map(([heading, value]) => (
              <div className="detail-section" key={heading}>

                <h3>{heading}</h3>

                <p style={{ whiteSpace: "pre-wrap" }}>
                  {value || "Information unavailable"}
                </p>

              </div>
            ))}

            <div className="detail-section">

              <h3>Required Documents</h3>

              {selectedScheme.documents?.length > 0 ? (
                selectedScheme.documents.map((doc, index) => (
                  <p key={index} style={{ whiteSpace: "pre-wrap" }}>
                    {doc}
                  </p>
                ))
              ) : (
                <p>Document information unavailable.</p>
              )}

            </div>

            {selectedScheme.tags?.length > 0 && (
              <div className="scheme-tags">

                {selectedScheme.tags.map((tag, index) => (
                  <span key={index}>{tag}</span>
                ))}

              </div>
            )}

            {selectedScheme.slug && (
              <a
                className="apply-btn"
                href={`https://www.myscheme.gov.in/schemes/${encodeURIComponent(selectedScheme.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Check on MyScheme
              </a>
            )}

            <p className="eligibility-note">
              Verify current eligibility and application requirements
              on the government portal.
            </p>

          </div>

        </div>
      )}

    </div>
  );
}

export default App;