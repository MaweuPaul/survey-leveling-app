import axios from 'axios';

export const broadcast = async (projectId, event, data) => {
  try {
    const url = process.env.GO_SERVICE_URL || 'http://localhost:5000';
    await axios.post(`${url}/internal/broadcast`, {
      projectId,
      event,
      data,
    });
  } catch (err) {
    console.error(`Broadcast failed [${event}]:`, err.message);
  }
};
