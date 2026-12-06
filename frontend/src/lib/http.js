// Show the server's own message instead of axios' generic one, keep its machine code, and sign out on an expired token.
export function installInterceptors(
  axiosInstance,
  { storage = globalThis.localStorage, redirect = (path) => window.location.assign(path) } = {}
) {
  return axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error.response?.status;
      error.message = error.response?.data?.message || error.message;
      error.apiCode = error.response?.data?.code;
      const isAuthCall = /\/api\/user\//.test(error.config?.url || '');
      if (status === 401 && !isAuthCall && storage?.getItem('token')) {
        storage.removeItem('token');
        redirect('/login');
      }
      return Promise.reject(error);
    }
  );
}
