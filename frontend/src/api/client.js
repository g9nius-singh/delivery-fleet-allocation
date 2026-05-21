import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export async function fetchData() {
  const { data } = await api.get('/data');
  return data;
}

export async function runComparison(trucks, orders) {
  const { data } = await api.post('/allocate/compare', { trucks, orders });
  return data;
}
