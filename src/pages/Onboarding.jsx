import { useState, useEffect } from 'react';
import { Plus, Loader, AlertCircle, CheckCircle, Trash2, Edit2 } from 'lucide-react';
import { API_URL } from '../config/api';
import styles from './Onboarding.module.css';

export default function Onboarding({ token }) {
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState('form'); // form, loading, success, error
  const [assistants, setAssistants] = useState([]);
  const [selectedAssistants, setSelectedAssistants] = useState([]); // Changed to array
  const [error, setError] = useState('');
  const [editingAssistantId, setEditingAssistantId] = useState(null);
  const [editingAssistantData, setEditingAssistantData] = useState(null);
  const [assigningOrgId, setAssigningOrgId] = useState(null);
  const [assigningOrgName, setAssigningOrgName] = useState('');
  const [selectedAssistantsToAssign, setSelectedAssistantsToAssign] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    organization_name: '',
  });

  // Management state
  const [organizations, setOrganizations] = useState([]);
  const [expandedOrgs, setExpandedOrgs] = useState({});
  const [isLoadingOrgs, setIsLoadingOrgs] = useState(false);

  // Add User state
  const [addingUserOrgId, setAddingUserOrgId] = useState(null);
  const [addingUserOrgName, setAddingUserOrgName] = useState('');
  const [addUserFormData, setAddUserFormData] = useState({
    email: '',
    password: '',
    full_name: '',
  });

  // Fetch available assistants from backend
  useEffect(() => {
    const fetchAssistants = async () => {
      if (!token) {
        setAssistants([]);
        return;
      }

      try {
        console.log('Fetching available assistants from backend...');
        const response = await fetch(`${API_URL}/api/assistants/vapi/available`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          console.log('VAPI assistants fetched:', data.assistants);
          const assistantsList = Array.isArray(data.assistants) ? data.assistants : [];

          if (assistantsList.length > 0) {
            setAssistants(assistantsList);
          } else {
            console.warn('No assistants returned from VAPI, trying fallback...');
            // Fallback: try to get assistants from organization database
            try {
              const fallbackResponse = await fetch(`${API_URL}/api/assistants`, {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });
              if (fallbackResponse.ok) {
                const fallbackData = await fallbackResponse.json();
                console.log('Fallback assistants from database:', fallbackData.assistants);
                setAssistants(fallbackData.assistants || []);
              }
            } catch (fallbackErr) {
              console.error('Fallback fetch failed:', fallbackErr);
            }
          }
        } else {
          const errorData = await response.json();
          console.error('Failed to fetch assistants:', response.status, errorData);
          setAssistants([]);
        }
      } catch (err) {
        console.error('Failed to fetch assistants from backend:', err);
        setAssistants([]);
      }
    };

    fetchAssistants();
  }, [token]);

  // Fetch all organizations with their users and assistants
  const fetchOrganizations = async () => {
    if (!token) return;

    setIsLoadingOrgs(true);
    try {
      const response = await fetch(`${API_URL}/api/users/all-organizations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Fetched organizations:', data);
        setOrganizations(data.organizations || []);
      } else {
        const errorData = await response.json();
        console.error('Failed to fetch organizations:', response.status, errorData);
        setError(`Failed to load organizations: ${errorData.error || response.statusText}`);
      }
    } catch (err) {
      console.error('Failed to fetch organizations:', err);
      setError(`Error loading organizations: ${err.message}`);
    } finally {
      setIsLoadingOrgs(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, [token]);

  // Listen for refresh events
  useEffect(() => {
    const handleRefresh = () => {
      fetchOrganizations();
    };

    window.addEventListener('refreshOrganizations', handleRefresh);
    return () => window.removeEventListener('refreshOrganizations', handleRefresh);
  }, [token]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError('');
  };

  const handleDeleteAssistant = async (assistantId, orgId) => {
    if (!window.confirm('Are you sure you want to delete this assistant?')) return;

    try {
      console.log('Deleting assistant:', assistantId, 'from org:', orgId);
      const url = new URL(`${API_URL}/api/assistants/${assistantId}`);
      if (orgId) {
        url.searchParams.append('org_id', orgId);
      }

      const response = await fetch(url.toString(), {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Delete response status:', response.status);

      if (response.ok) {
        setSuccessMessage('Assistant deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      } else {
        const errorData = await response.json();
        console.error('Delete failed:', errorData);
        setError(errorData.error || 'Failed to delete assistant');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError('Error deleting assistant: ' + err.message);
    }
  };

  const handleDeleteUser = async (userId, orgId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      console.log('Deleting user:', userId, 'from org:', orgId);
      const url = new URL(`${API_URL}/api/users/${userId}`);
      if (orgId) {
        url.searchParams.append('org_id', orgId);
      }

      const response = await fetch(url.toString(), {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Delete user response status:', response.status);

      if (response.ok) {
        setSuccessMessage('User deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      } else {
        const errorData = await response.json();
        console.error('Delete user failed:', errorData);
        setError(errorData.error || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Delete user error:', err);
      setError('Error deleting user: ' + err.message);
    }
  };

  const handleDeleteOrganization = async (orgId) => {
    if (!window.confirm('Are you sure you want to delete this organization? This action cannot be undone.')) return;

    try {
      console.log('Deleting organization:', orgId);
      const response = await fetch(`${API_URL}/api/users/organizations/${orgId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Delete organization response status:', response.status);

      if (response.ok) {
        setSuccessMessage('Organization deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      } else {
        const errorData = await response.json();
        console.error('Delete organization failed:', errorData);
        setError(errorData.error || 'Failed to delete organization');
      }
    } catch (err) {
      console.error('Delete organization error:', err);
      setError('Error deleting organization: ' + err.message);
    }
  };

  const handleEditAssistant = (assistant) => {
    setEditingAssistantId(assistant.id);
    setEditingAssistantData({ ...assistant });
  };

  const handleSaveAssistant = async () => {
    if (!editingAssistantData) return;

    try {
      const response = await fetch(`${API_URL}/api/assistants/${editingAssistantId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          description: editingAssistantData.description,
        }),
      });

      if (response.ok) {
        setSuccessMessage('Assistant updated successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        setEditingAssistantId(null);
        setEditingAssistantData(null);
        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      } else {
        setError('Failed to update assistant');
      }
    } catch (err) {
      setError('Error updating assistant: ' + err.message);
    }
  };

  const handleOpenAssignModal = (org) => {
    console.log('Opening assign modal for org:', org);
    console.log('Available assistants:', assistants);
    setAssigningOrgId(org.id);
    setAssigningOrgName(org.name);
    setSelectedAssistantsToAssign([]);
  };

  const handleAssignAssistants = async () => {
    if (selectedAssistantsToAssign.length === 0) {
      setError('Please select at least one assistant');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      setSuccessMessage('');
      let assignedCount = 0;
      let failedCount = 0;

      // Assign each selected assistant to the organization
      for (const assistantId of selectedAssistantsToAssign) {
        // Check if already assigned
        const assistant = assistants.find(a => a.id === assistantId);
        if (!assistant) {
          console.warn(`Assistant ${assistantId} not found in list`);
          continue;
        }

        console.log(`Assigning assistant: ${assistant.name} (${assistantId}) to org ${assigningOrgId}`);

        // Check if assistant already exists in this organization
        const existingAssistants = organizations.find(o => o.id === assigningOrgId)?.assistants || [];
        const alreadyAssigned = existingAssistants.some(a => a.vapi_assistant_id === assistantId);

        if (alreadyAssigned) {
          console.warn(`Assistant ${assistantId} already assigned to this organization`);
          assignedCount++;
          continue;
        }

        const url = new URL(`${API_URL}/api/assistants`);
        url.searchParams.append('org_id', assigningOrgId);

        const response = await fetch(url.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            vapi_assistant_id: assistantId,
            name: assistant.name,
            description: assistant.description || '',
            model: typeof assistant.model === 'string' ? assistant.model : (assistant.model?.model || 'gpt-4'),
            voice_id: assistant.voice_id || (assistant.voice?.voiceId),
            voice_name: assistant.voice_name || (assistant.voice?.voiceName),
            system_prompt: assistant.system_prompt || assistant.systemPrompt || '',
            first_message: assistant.first_message || assistant.firstMessage || '',
            end_call_message: assistant.end_call_message || assistant.endCallMessage || '',
            backchanneling_enabled: assistant.backchanneling_enabled || assistant.backchannelingEnabled || false,
            transcriber_type: assistant.transcriber_type || assistant.transcriber?.provider,
            full_config: assistant,
          }),
        });

        console.log(`Assign response status: ${response.status}`);

        if (response.ok) {
          assignedCount++;
          console.log(`Successfully assigned assistant ${assistantId}`);
        } else if (response.status === 409) {
          // Already exists, count as success and skip
          console.log(`Assistant ${assistantId} already exists in organization, skipping`);
          assignedCount++;
        } else {
          const errorData = await response.json();
          failedCount++;
          console.error(`Failed to assign assistant ${assistantId}:`, errorData);
          setError(`Failed to assign ${assistant.name}: ${errorData.error}`);
        }
      }

      if (assignedCount > 0) {
        setSuccessMessage(`Successfully assigned ${assignedCount} assistant(s) to ${assigningOrgName}`);
        setTimeout(() => setSuccessMessage(''), 3000);
        setAssigningOrgId(null);
        setAssigningOrgName('');
        setSelectedAssistantsToAssign([]);

        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      }

      if (failedCount > 0) {
        setError(`Failed to assign ${failedCount} assistant(s). Check console for details.`);
      }
    } catch (err) {
      console.error('Assign assistants error:', err);
      setError('Error assigning assistants: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Validation
    if (!addUserFormData.email || !addUserFormData.password || !addUserFormData.full_name) {
      setError('All fields are required');
      setIsLoading(false);
      return;
    }

    if (addUserFormData.password.length < 8) {
      setError('Password must be at least 8 characters');
      setIsLoading(false);
      return;
    }

    try {
      const url = new URL(`${API_URL}/api/users`);
      url.searchParams.append('org_id', addingUserOrgId);

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: addUserFormData.email,
          password: addUserFormData.password,
          full_name: addUserFormData.full_name,
          role: 'member',
        }),
      });

      if (response.ok) {
        setSuccessMessage(`User ${addUserFormData.full_name} added successfully to ${addingUserOrgName}`);
        setTimeout(() => setSuccessMessage(''), 3000);
        setAddingUserOrgId(null);
        setAddingUserOrgName('');
        setAddUserFormData({ email: '', password: '', full_name: '' });

        // Refresh organizations
        const event = new CustomEvent('refreshOrganizations');
        window.dispatchEvent(event);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to add user');
      }
    } catch (err) {
      console.error('Add user error:', err);
      setError('Error adding user: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Validation
    if (!formData.email || !formData.password || !formData.full_name || !formData.organization_name) {
      setError('All fields are required');
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/register-client`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          full_name: formData.full_name,
          organization_name: formData.organization_name,
          selected_assistant_ids: selectedAssistants, // Changed to array
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to register client');
      }

      const data = await response.json();

      setSuccessMessage(
        `Client registered successfully! Organization: ${data.client.organization_name}`
      );

      // Reset form
      setFormData({
        email: '',
        password: '',
        full_name: '',
        organization_name: '',
      });
      setSelectedAssistants([]);

      // Refresh organizations list
      const event = new CustomEvent('refreshOrganizations');
      window.dispatchEvent(event);

      // Close modal immediately
      setShowModal(false);
      setStep('form');
      setSuccessMessage('');
    } catch (err) {
      setError(err.message || 'Failed to register client');
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Client Management</h1>
          <p className={styles.subtitle}>Create and manage client organizations and their assistants</p>
        </div>
        <button
          onClick={() => {
            setShowModal(true);
            setStep('form');
            setError('');
          }}
          className={styles.createClientBtn}
        >
          <Plus size={18} />
          Create Client
        </button>
      </div>

      {(step === 'success' || successMessage) && (
        <div className={styles.successAlert}>
          <CheckCircle size={24} />
          <div>
            <p className={styles.alertTitle}>Success!</p>
            <p className={styles.alertMessage}>{successMessage}</p>
          </div>
        </div>
      )}

      {(step === 'error' || error) && error && (
        <div className={styles.errorAlert}>
          <AlertCircle size={24} />
          <div>
            <p className={styles.alertTitle}>Error</p>
            <p className={styles.alertMessage}>{error}</p>
          </div>
        </div>
      )}

      {/* Modal for Creating Client */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => !isLoading && setShowModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Create New Client</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={isLoading}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.modalForm}>
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Client Information</h2>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="organization_name">
              Organization Name *
            </label>
            <input
              id="organization_name"
              type="text"
              className={styles.input}
              value={formData.organization_name}
              onChange={(e) => handleInputChange('organization_name', e.target.value)}
              placeholder="e.g., Acme Corp"
              disabled={isLoading}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="full_name">
              Full Name *
            </label>
            <input
              id="full_name"
              type="text"
              className={styles.input}
              value={formData.full_name}
              onChange={(e) => handleInputChange('full_name', e.target.value)}
              placeholder="e.g., John Doe"
              disabled={isLoading}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">
              Email Address *
            </label>
            <input
              id="email"
              type="email"
              className={styles.input}
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="e.g., john@acme.com"
              disabled={isLoading}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="password">
              Password *
            </label>
            <input
              id="password"
              type="password"
              className={styles.input}
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder="Min 8 characters"
              disabled={isLoading}
            />
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Assign Assistants</h2>
          <p className={styles.sectionDescription}>
            Optionally select one or more assistants for this client (can be changed later)
          </p>

          {assistants.length > 0 ? (
            <div className={styles.formGroup}>
              <label className={styles.label}>Select Assistants</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {assistants.map((assistant) => (
                  <label key={assistant.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedAssistants.includes(assistant.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedAssistants([...selectedAssistants, assistant.id]);
                        } else {
                          setSelectedAssistants(selectedAssistants.filter(id => id !== assistant.id));
                        }
                      }}
                      disabled={isLoading}
                      style={{ cursor: 'pointer' }}
                    />
                    <span style={{ color: '#000', fontWeight: 500 }}>{assistant.name || `Assistant ${assistant.id.substring(0, 8)}`}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <p className={styles.noAssistants}>No assistants available. Create one in VAPI to assign during onboarding.</p>
          )}
        </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isLoading}
                  className={styles.cancelButton}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader size={18} className={styles.spinner} />
                      Creating Client...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Register Client
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Organizations Management Section */}
      <div className={styles.managementSection}>
        <h2 className={styles.managementTitle}>Manage Organizations</h2>

        {isLoadingOrgs ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
            <Loader size={24} style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ marginLeft: '12px' }}>Loading organizations...</span>
          </div>
        ) : organizations.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No organizations created yet</p>
        ) : (
          <div className={styles.organizationsTable}>
            {organizations.map((org) => (
              <div key={org.id} className={styles.organizationCard}>
                <div className={styles.orgHeader}>
                  <div
                    onClick={() => setExpandedOrgs(prev => ({ ...prev, [org.id]: !prev[org.id] }))}
                    style={{ cursor: 'pointer', flex: 1 }}
                  >
                    <h3 className={styles.orgName}>{org.name}</h3>
                    <p className={styles.orgStats}>
                      {org.users.length} user{org.users.length !== 1 ? 's' : ''} • {org.assistants.length} assistant{org.assistants.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '20px' }}>{expandedOrgs[org.id] ? '▼' : '▶'}</span>
                    <button
                      onClick={() => handleDeleteOrganization(org.id)}
                      className={styles.deleteBtn}
                      title="Delete organization"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {expandedOrgs[org.id] && (
                  <div className={styles.orgContent}>
                    {/* Users Section */}
                    <div className={styles.subsection}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0 }}>Users</h4>
                        <button
                          onClick={() => {
                            setAddingUserOrgId(org.id);
                            setAddingUserOrgName(org.name);
                            setAddUserFormData({ email: '', password: '', full_name: '' });
                            setError('');
                          }}
                          className={styles.assignBtn}
                          title="Add user to organization"
                        >
                          <Plus size={16} />
                          Add User
                        </button>
                      </div>
                      <div className={styles.itemsList}>
                        {org.users.map(user => (
                          <div key={user.id} className={styles.listItem}>
                            <div>
                              <p className={styles.itemName}>{user.full_name}</p>
                              <p className={styles.itemEmail}>{user.email}</p>
                              <p className={styles.itemRole}>{user.role}</p>
                            </div>
                            <button
                              onClick={() => handleDeleteUser(user.id, org.id)}
                              className={styles.deleteBtn}
                              title="Delete user"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Assistants Section */}
                    <div className={styles.subsection}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0 }}>Assistants</h4>
                        <button
                          onClick={() => handleOpenAssignModal(org)}
                          className={styles.assignBtn}
                          title="Assign more assistants"
                        >
                          <Plus size={16} />
                          Assign Assistant
                        </button>
                      </div>
                      <div className={styles.itemsList}>
                        {org.assistants.length === 0 ? (
                          <p style={{ color: '#999', fontSize: '14px' }}>No assistants assigned</p>
                        ) : (
                          org.assistants.map(assistant => (
                            <div key={assistant.id} className={styles.listItem}>
                              <div>
                                <p className={styles.itemName}>{assistant.name || 'Unknown'}</p>
                                <p className={styles.itemModel}>
                                  {typeof assistant.model === 'string'
                                    ? assistant.model
                                    : (assistant.model?.model || 'N/A')}
                                </p>
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  onClick={() => handleEditAssistant(assistant)}
                                  className={styles.editBtn}
                                  title="Edit assistant"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button
                                  onClick={() => handleDeleteAssistant(assistant.id, org.id)}
                                  className={styles.deleteBtn}
                                  title="Delete assistant"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Assistant Modal */}
      {editingAssistantId && editingAssistantData && (
        <div className={styles.modalOverlay} onClick={() => !isLoading && setEditingAssistantId(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Edit Assistant</h2>
              <button
                type="button"
                onClick={() => setEditingAssistantId(null)}
                disabled={isLoading}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>

            <div className={styles.editModalContent}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Assistant Name (Read-only)</label>
                <input
                  type="text"
                  className={styles.input}
                  value={editingAssistantData.name || ''}
                  disabled={true}
                  style={{ backgroundColor: '#f3f4f6', color: '#6b7280' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Description</label>
                <textarea
                  className={styles.input}
                  style={{ minHeight: '100px', fontFamily: 'inherit' }}
                  value={editingAssistantData.description || ''}
                  onChange={(e) =>
                    setEditingAssistantData({
                      ...editingAssistantData,
                      description: e.target.value,
                    })
                  }
                  disabled={isLoading}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setEditingAssistantId(null)}
                  disabled={isLoading}
                  className={styles.cancelButton}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAssistant}
                  className={styles.submitButton}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader size={18} className={styles.spinner} />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Assistants Modal */}
      {assigningOrgId && (
        <div className={styles.modalOverlay} onClick={() => !isLoading && setAssigningOrgId(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Assign Assistants to {assigningOrgName}</h2>
              <button
                type="button"
                onClick={() => setAssigningOrgId(null)}
                disabled={isLoading}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>

            <div className={styles.editModalContent}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                  Select one or more assistants to assign to this organization
                </p>
                {assistants.length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
                    <p>Loading assistants...</p>
                  </div>
                )}
                {assistants.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {assistants.map((assistant) => (
                      <div
                        key={assistant.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          cursor: 'pointer',
                          padding: '12px',
                          background: '#f9fafb',
                          border: '1px solid #e5e5e5',
                          borderRadius: '6px',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f3f4f6';
                          e.currentTarget.style.borderColor = '#d1d5db';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                          e.currentTarget.style.borderColor = '#e5e5e5';
                        }}
                        onClick={() => {
                          if (!isLoading) {
                            if (selectedAssistantsToAssign.includes(assistant.id)) {
                              setSelectedAssistantsToAssign(
                                selectedAssistantsToAssign.filter(id => id !== assistant.id)
                              );
                            } else {
                              setSelectedAssistantsToAssign([...selectedAssistantsToAssign, assistant.id]);
                            }
                          }
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedAssistantsToAssign.includes(assistant.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAssistantsToAssign([...selectedAssistantsToAssign, assistant.id]);
                            } else {
                              setSelectedAssistantsToAssign(
                                selectedAssistantsToAssign.filter(id => id !== assistant.id)
                              );
                            }
                          }}
                          disabled={isLoading}
                          style={{ cursor: 'pointer' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ margin: 0, fontWeight: 600, color: '#1f2937' }}>
                            {assistant.name || 'Unknown Assistant'}
                          </div>
                          <div style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
                            {typeof assistant.model === 'string'
                              ? assistant.model
                              : (assistant.model?.model || 'N/A')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: '#999', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                    No assistants available to assign
                  </div>
                )}
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setAssigningOrgId(null)}
                  disabled={isLoading}
                  className={styles.cancelButton}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssignAssistants}
                  className={styles.submitButton}
                  disabled={isLoading || selectedAssistantsToAssign.length === 0}
                >
                  {isLoading ? (
                    <>
                      <Loader size={18} className={styles.spinner} />
                      Assigning...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Assign ({selectedAssistantsToAssign.length})
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {addingUserOrgId && (
        <div className={styles.modalOverlay} onClick={() => !isLoading && setAddingUserOrgId(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Add User to {addingUserOrgName}</h2>
              <button
                type="button"
                onClick={() => setAddingUserOrgId(null)}
                disabled={isLoading}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddUser} className={styles.form}>
              {error && (
                <div className={styles.errorAlert}>
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="adduser-email">Email Address *</label>
                <input
                  id="adduser-email"
                  type="email"
                  placeholder="user@example.com"
                  value={addUserFormData.email}
                  onChange={(e) => setAddUserFormData({ ...addUserFormData, email: e.target.value })}
                  disabled={isLoading}
                  required
                  style={{ color: '#000', padding: '14px 18px', fontSize: '16px' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="adduser-fullname">Full Name *</label>
                <input
                  id="adduser-fullname"
                  type="text"
                  placeholder="John Doe"
                  value={addUserFormData.full_name}
                  onChange={(e) => setAddUserFormData({ ...addUserFormData, full_name: e.target.value })}
                  disabled={isLoading}
                  required
                  style={{ color: '#000', padding: '14px 18px', fontSize: '16px' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="adduser-password">Password *</label>
                <input
                  id="adduser-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={addUserFormData.password}
                  onChange={(e) => setAddUserFormData({ ...addUserFormData, password: e.target.value })}
                  disabled={isLoading}
                  required
                  style={{ color: '#000', padding: '14px 18px', fontSize: '16px' }}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setAddingUserOrgId(null)}
                  disabled={isLoading}
                  className={styles.cancelButton}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader size={18} className={styles.spinner} />
                      Adding User...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Add User
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
