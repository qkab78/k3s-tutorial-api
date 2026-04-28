/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'

const ComicsController = () => import('#controllers/comics_controller')

router.on('/').renderInertia('home').as('home')
router.get('/search', [ComicsController, 'search']).as('series.search')
router.get('/series/:id', [ComicsController, 'show']).as('series.show')

router.get('/api/series/suggest', [ComicsController, 'suggest']).as('api.suggest')
router.get('/api/series/search', [ComicsController, 'apiSearch']).as('api.search')
router.get('/api/series/:id/timeline', [ComicsController, 'apiTimeline']).as('api.timeline')
