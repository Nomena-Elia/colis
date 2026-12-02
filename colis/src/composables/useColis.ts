// import {ref, onMounted} from 'vue';
// import type { Colis } from '@/models/colis';
// import { AuthService } from '@/services/auth';
// import { services } from '@/services/services'; 

// import { getOperationErrorMessage } from '@/utils/errors';

// export function useColis() {
//   const items = ref<Colis[]>([]);
//   const loading = ref(true);
//   const error = ref('');
//   const pageSize = 20;
//   const limit = ref(pageSize);
//   const hasMore = ref(false);

//   async function load() {
//     loading.value = true; error.value = '';
//     try {
//       const user = await AuthService.getCurrentUser();
//       if (!user) return;
//       items.value = await services.getMyColis(user.uid, limit.value);
//       hasMore.value = items.value.length === limit.value;
//     } catch (e) {
//       error.value = getOperationErrorMessage(e, 'Impossible de charger vos colis.');
//     } finally { loading.value = false; }
//   }
//   async function loadMore() { limit.value += pageSize; await load(); }

//   onMounted(load);
//   return { items, loading, error, hasMore, load, loadMore };
// }