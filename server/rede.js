// O endereço do site (para montar o link que vai para o cliente), automático (dono, 09/12/2026): o da variável
// HUB_SITE, que a publicação põe (https://hub.elevmuniz.com.br); aqui no computador, o do próprio servidor.
// O antigo campo de Configurações › Geral não vale mais.
export function enderecoBase() {
  return (process.env.HUB_SITE || `http://localhost:${process.env.PORT || 3180}`).replace(/\/+$/, '');
}
