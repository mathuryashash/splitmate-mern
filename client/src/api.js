import axios from 'axios';

const http = axios.create({ baseURL: '/api' });

export async function createGroup(payload) {
  const { data } = await http.post('/groups', payload);
  return data.group;
}

export async function getGroup(groupId) {
  const { data } = await http.get(`/groups/${groupId}`);
  return data.group;
}

export async function listExpenses(groupId) {
  const { data } = await http.get(`/groups/${groupId}/expenses`);
  return data.expenses;
}

export async function createExpense(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/expenses`, payload);
  return data.expense;
}

export async function updateExpense(groupId, expenseId, payload) {
  const { data } = await http.put(`/groups/${groupId}/expenses/${expenseId}`, payload);
  return data.expense;
}

export async function deleteExpense(groupId, expenseId) {
  const { data } = await http.delete(`/groups/${groupId}/expenses/${expenseId}`);
  return data;
}

export async function getBalances(groupId) {
  const { data } = await http.get(`/groups/${groupId}/balances`);
  return data;
}

export async function createSettlement(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/settlements`, payload);
  return data.settlement;
}

export async function getActivity(groupId) {
  const { data } = await http.get(`/groups/${groupId}/activity`);
  return data.activity;
}

export function getApiError(error) {
  const details = error.response?.data?.details || [];
  const isInvalidGroupId = error.response?.status === 400
    && details.some(({ field, message }) => (
      field === 'id' && /group id must be a valid mongodb id/i.test(message)
    ));

  return {
    message: isInvalidGroupId
      ? "That doesn't look like a SplitMate group link or ID."
      : error.response?.data?.error || error.message || 'Request failed',
    details,
  };
}
